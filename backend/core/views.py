import os
from decimal import Decimal
from django.db.models import Sum, Count
from django.contrib.auth.models import User
from rest_framework import generics, viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from .models import Business, Product, Customer, Order
from .serializers import RegisterSerializer, BusinessSerializer, ProductSerializer, CustomerSerializer, OrderSerializer

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

def get_business(user):
    business, _ = Business.objects.get_or_create(owner=user)
    return business

class BusinessView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessSerializer
    def get_object(self): return get_business(self.request.user)

class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    def get_queryset(self): return Product.objects.filter(business=get_business(self.request.user))
    def perform_create(self, serializer): serializer.save(business=get_business(self.request.user))

class CustomerViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerSerializer
    def get_queryset(self): return Customer.objects.filter(business=get_business(self.request.user))
    def perform_create(self, serializer): serializer.save(business=get_business(self.request.user))

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    def get_queryset(self): return Order.objects.filter(business=get_business(self.request.user)).select_related("customer")
    def perform_create(self, serializer):
        customer = serializer.validated_data["customer"]
        if customer.business_id != get_business(self.request.user).id:
            raise ValueError("Customer does not belong to this business.")
        serializer.save(business=get_business(self.request.user))

@api_view(["GET"])
def dashboard_summary(request):
    business = get_business(request.user)
    products = Product.objects.filter(business=business)
    orders = Order.objects.filter(business=business)
    return Response({
        "product_count": products.count(),
        "customer_count": Customer.objects.filter(business=business).count(),
        "order_count": orders.count(),
        "revenue": str(orders.exclude(status="cancelled").aggregate(v=Sum("total"))["v"] or Decimal("0")),
        "recent_orders": OrderSerializer(orders[:5], many=True).data,
        "low_stock": ProductSerializer(products.filter(stock__lte=5)[:5], many=True).data,
    })

@api_view(["POST"])
def ai_product_copy(request):
    name = request.data.get("name", "").strip()
    details = request.data.get("details", "").strip()
    if not name:
        return Response({"error":"Product name is required."}, status=400)
    api_key = os.getenv("OPENAI_API_KEY")
    if api_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=api_key)
            result = client.responses.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
                input=f"Write a truthful, persuasive ecommerce product description in clear English. Do not invent specifications. Product: {name}. Details: {details}. Return only the description."
            )
            description = result.output_text
        except Exception as exc:
            return Response({"error":"AI provider error. Check API key/model configuration.", "detail":str(exc)}, status=502)
    else:
        description = f"Discover {name} — a thoughtful choice for your everyday needs. {details}".strip()
        description += "\\n\\nAdd verified product features, sizing, materials and delivery information before publishing."
    return Response({"description":description, "mode":"live-ai" if api_key else "demo"})
