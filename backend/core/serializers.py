from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import F
from rest_framework import serializers
from .models import Business, Product, Customer, Order, OrderItem


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    business_name = serializers.CharField(
        write_only=True,
        required=False,
        default="My NEXORA Store"
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "business_name"]

    def create(self, validated):
        business_name = validated.pop("business_name")
        user = User.objects.create_user(**validated)
        Business.objects.create(owner=user, name=business_name)
        return user


class BusinessSerializer(serializers.ModelSerializer):

    logo = serializers.ImageField(
        required=False,
        allow_null=True
    )

    banner = serializers.ImageField(
        required=False,
        allow_null=True
    )

    class Meta:
        model = Business
        fields = [
            "id",
            "name",
            "currency",
            "description",
            "logo",
            "banner",
            "created_at"
        ]

        read_only_fields = [
            "id",
            "created_at"
        ]


class ProductSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(
        required=False,
        allow_null=True
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "sku",
            "description",
            "price",
            "stock",
            "image_url",
            "image",
            "is_active",
            "created_at"
        ]
        read_only_fields = ["id", "created_at"]


class CustomerSerializer(serializers.ModelSerializer):

    total_orders = serializers.SerializerMethodField()

    total_purchase = serializers.SerializerMethodField()

    order_history = serializers.SerializerMethodField()

    class Meta:
        model = Customer
        fields = [
            "id",
            "name",
            "phone",
            "email",
            "address",
            "created_at",
            "total_orders",
            "total_purchase",
            "order_history"
        ]

        read_only_fields = [
            "id",
            "created_at",
            "total_orders",
            "total_purchase",
            "order_history"
        ]

    def get_total_orders(self, customer):
        return customer.orders.filter(
            business_id=customer.business_id
        ).count()

    def get_total_purchase(self, customer):
        orders = customer.orders.filter(
            business_id=customer.business_id
        ).exclude(status="cancelled")

        total = sum(
            (order.total for order in orders),
            0
        )

        return str(total)

    def get_order_history(self, customer):
        orders = customer.orders.filter(
            business_id=customer.business_id
        ).prefetch_related("items__product")

        return OrderSerializer(
            orders,
            many=True
        ).data

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    unit_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "quantity",
            "unit_price"
        ]
        read_only_fields = ["id", "unit_price"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    customer_name = serializers.CharField(
        source="customer.name",
        read_only=True
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "customer",
            "customer_name",
            "status",
            "total",
            "note",
            "items",
            "created_at"
        ]

        read_only_fields = [
            "id",
            "total",
            "created_at"
        ]

    def validate(self, attrs):
        request = self.context.get("request")

        if not request:
            return attrs

        business = getattr(request.user, "business", None)

        if not business:
            raise serializers.ValidationError(
                "Business profile not found."
            )

        customer = attrs.get("customer")

        if customer and customer.business_id != business.id:
            raise serializers.ValidationError({
                "customer": "This customer does not belong to your business."
            })

        items = attrs.get("items")

        if items is not None:
            if not items:
                raise serializers.ValidationError({
                    "items": "At least one product is required."
                })

            for item in items:
                product = item["product"]
                quantity = item["quantity"]

                if product.business_id != business.id:
                    raise serializers.ValidationError({
                        "items": "A product does not belong to your business."
                    })

                if not product.is_active:
                    raise serializers.ValidationError({
                        "items": f"{product.name} is inactive."
                    })

                if quantity < 1:
                    raise serializers.ValidationError({
                        "items": "Quantity must be at least 1."
                    })

        return attrs

    def create(self, validated_data):
        items_data = validated_data.pop("items")
        business = validated_data.pop("business")

        with transaction.atomic():
            order = Order.objects.create(
                business=business,
                **validated_data
            )

            total = 0

            for item in items_data:
                product = Product.objects.select_for_update().get(
                    id=item["product"].id,
                    business=business
                )

                quantity = item["quantity"]

                if product.stock < quantity:
                    raise serializers.ValidationError({
                        "stock": (
                            f"Insufficient stock for {product.name}. "
                            f"Available: {product.stock}"
                        )
                    })

                unit_price = product.price

                Product.objects.filter(
                    id=product.id,
                    stock__gte=quantity
                ).update(stock=F("stock") - quantity)

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    unit_price=unit_price
                )

                total += unit_price * quantity

            order.total = total
            order.save(update_fields=["total"])

        return order

    def update(self, instance, validated_data):
        if "items" in validated_data or "customer" in validated_data:
            raise serializers.ValidationError(
                "Order products and customer cannot be changed after creation."
            )

        return super().update(instance, validated_data)