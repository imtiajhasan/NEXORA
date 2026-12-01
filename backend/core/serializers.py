from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Business, Product, Customer, Order, OrderItem

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    business_name = serializers.CharField(write_only=True, required=False, default="My NEXORA Store")
    class Meta:
        model = User
        fields = ["id","username","email","password","business_name"]
    def create(self, validated):
        business_name = validated.pop("business_name")
        user = User.objects.create_user(**validated)
        Business.objects.create(owner=user, name=business_name)
        return user

class BusinessSerializer(serializers.ModelSerializer):
    class Meta: model = Business; fields = ["id","name","currency","created_at"]

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ["id","name","sku","description","price","stock","image_url","is_active","created_at"]
        read_only_fields = ["id","created_at"]

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id","name","phone","email","address","created_at"]
        read_only_fields = ["id","created_at"]

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    class Meta: model = OrderItem; fields = ["id","product","product_name","quantity","unit_price"]

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source="customer.name", read_only=True)
    class Meta:
        model = Order
        fields = ["id","customer","customer_name","status","total","note","items","created_at"]
        read_only_fields = ["id","total","created_at","items"]
