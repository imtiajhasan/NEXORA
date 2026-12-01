from django.contrib import admin
from .models import Business, Product, Customer, Order, OrderItem
admin.site.register([Business, Product, Customer, Order, OrderItem])
