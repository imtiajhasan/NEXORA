import os
from decimal import Decimal

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Sum, F

from rest_framework import generics, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from .models import Business, Product, Customer, Order, OrderItem
from rest_framework import status
from .serializers import (
    RegisterSerializer,
    BusinessSerializer,
    ProductSerializer,
    CustomerSerializer,
    OrderSerializer,
)
# PUBLIC STORE - PRODUCT LIST
@api_view(["GET"])
@permission_classes([AllowAny])
def public_store_products(request, business_id):

    try:
        business = Business.objects.get(id=business_id)
    except Business.DoesNotExist:
        return Response(
            {"error": "Store not found."},
            status=404
        )

    products = Product.objects.filter(
        business=business,
        is_active=True,
        stock__gt=0
    )

    serializer = ProductSerializer(
        products,
        many=True,
        context={"request": request}
    )

    return Response({
        "store_name": business.name,
        "currency": business.currency,
        "description": business.description,
        "logo": (
            request.build_absolute_uri(business.logo.url)
            if business.logo else None
        ),
        "banner": (
            request.build_absolute_uri(business.banner.url)
            if business.banner else None
        ),
        "products": serializer.data
    })
# PUBLIC STORE - CUSTOMER CHECKOUT
@api_view(["POST"])
@permission_classes([AllowAny])
@transaction.atomic
def public_create_order(request, business_id):

    try:
        business = Business.objects.get(id=business_id)
    except Business.DoesNotExist:
        return Response(
            {"error": "Store not found."},
            status=404
        )

    name = request.data.get("name", "").strip()
    phone = request.data.get("phone", "").strip()
    address = request.data.get("address", "").strip()
    email = request.data.get("email", "").strip()
    note = request.data.get("note", "").strip()
    items = request.data.get("items", [])

    if not name or not phone or not address:
        return Response(
            {"error": "Name, phone and address are required."},
            status=400
        )

    if not isinstance(items, list) or not items:
        return Response(
            {"error": "Please add at least one product."},
            status=400
        )

    quantities = {}

    try:
        for item in items:
            product_id = int(item["product"])
            quantity = int(item["quantity"])

            if quantity < 1:
                raise ValueError

            quantities[product_id] = (
                quantities.get(product_id, 0) + quantity
            )

    except (KeyError, TypeError, ValueError):
        return Response(
            {"error": "Invalid product or quantity."},
            status=400
        )

    customer, created = Customer.objects.get_or_create(
        business=business,
        phone=phone,
        defaults={
            "name": name,
            "email": email,
            "address": address
        }
    )

    if not created:
        customer.name = name
        customer.email = email
        customer.address = address
        customer.save()

    order = Order.objects.create(
        business=business,
        customer=customer,
        status="pending",
        note=note
    )

    total = Decimal("0.00")

    for product_id, quantity in quantities.items():

        try:
            product = Product.objects.select_for_update().get(
                id=product_id,
                business=business,
                is_active=True
            )
        except Product.DoesNotExist:
            raise ValidationError(
                {"product": f"Product ID {product_id} is unavailable."}
            )

        if product.stock < quantity:
            raise ValidationError(
                {"stock": f"Insufficient stock for {product.name}."}
            )

        unit_price = product.price

        product.stock -= quantity
        product.save(update_fields=["stock"])

        OrderItem.objects.create(
            order=order,
            product=product,
            quantity=quantity,
            unit_price=unit_price
        )

        total += unit_price * quantity

    order.total = total
    order.save(update_fields=["total"])

    return Response({
        "message": "Order placed successfully!",
        "order_id": order.id,
        "customer": customer.name,
        "total": str(order.total),
        "status": order.status
    }, status=status.HTTP_201_CREATED)
# BUSINESS
def get_business(user):
    business, _ = Business.objects.get_or_create(owner=user)
    return business


# REGISTRATION
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


# BUSINESS SETTINGS
class BusinessView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessSerializer
    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def get_object(self):
        return get_business(self.request.user)
    # PRODUCTS
class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Product.objects.filter(
            business=get_business(self.request.user)
        )

    def perform_create(self, serializer):
        serializer.save(
            business=get_business(self.request.user)
        )
# CUSTOMERS
class CustomerViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Customer.objects.filter(
            business=get_business(self.request.user)
        )

    def perform_create(self, serializer):
        serializer.save(
            business=get_business(self.request.user)
        )


# ORDERS
class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Order.objects
            .filter(business=get_business(self.request.user))
            .select_related("customer")
            .prefetch_related("items__product")
        )

    def perform_create(self, serializer):
        serializer.save(
            business=get_business(self.request.user)
        )

    @transaction.atomic
    def perform_update(self, serializer):
        order = self.get_queryset().select_for_update().get(
            pk=serializer.instance.pk
        )

        old_status = order.status
        new_status = serializer.validated_data.get(
            "status", old_status
        )

        # Cancelled order cannot be reopened
        if old_status == "cancelled" and new_status != "cancelled":
            raise ValidationError(
                "A cancelled order cannot be reopened."
            )

        serializer.save()

        # Restore stock when order is cancelled
        if old_status != "cancelled" and new_status == "cancelled":
            for item in order.items.all():
                Product.objects.filter(
                    id=item.product_id,
                    business=order.business
                ).update(
                    stock=F("stock") + item.quantity
                )


# DASHBOARD
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    business = get_business(request.user)

    products = Product.objects.filter(
        business=business
    )

    orders = Order.objects.filter(
        business=business
    )

    revenue = (
        orders.exclude(status="cancelled")
        .aggregate(v=Sum("total"))["v"]
        or Decimal("0")
    )

    return Response({
        "product_count": products.count(),

        "customer_count": Customer.objects.filter(
            business=business
        ).count(),

        "order_count": orders.count(),

        "revenue": str(revenue),

        "recent_orders": OrderSerializer(
            orders[:5],
            many=True
        ).data,

        "low_stock": ProductSerializer(
            products.filter(stock__lte=5)[:5],
            many=True
        ).data,
    })


# AI PRODUCT DESCRIPTION
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def ai_product_copy(request):

    name = request.data.get("name", "").strip()
    details = request.data.get("details", "").strip()

    if not name:
        return Response(
            {"error": "Product name is required."},
            status=400
        )

    api_key = os.getenv("OPENAI_API_KEY")

    if api_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=api_key)

            result = client.responses.create(
                model=os.getenv(
                    "OPENAI_MODEL",
                    "gpt-4.1-mini"
                ),
                input=(
                    "Write a truthful, persuasive ecommerce "
                    "product description in clear English. "
                    "Do not invent specifications. "
                    f"Product: {name}. "
                    f"Details: {details}. "
                    "Return only the description."
                )
            )

            description = result.output_text

        except Exception:
            return Response(
                {
                    "error": (
                        "AI provider error. "
                        "Check API key/model configuration."
                    )
                },
                status=502
            )

    else:
        description = (
            f"Discover {name} — a thoughtful choice "
            f"for your everyday needs. {details}"
        ).strip()

        description += (
            "\n\nAdd verified product features, sizing, "
            "materials and delivery information before publishing."
        )

    return Response({
        "description": description,
        "mode": "live-ai" if api_key else "demo"
    })