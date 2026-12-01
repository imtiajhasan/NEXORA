from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import RegisterView, BusinessView, ProductViewSet, CustomerViewSet, OrderViewSet, dashboard_summary, ai_product_copy, public_store_products, public_create_order
router = DefaultRouter()
router.register("products", ProductViewSet, basename="products")
router.register("customers", CustomerViewSet, basename="customers")
router.register("orders", OrderViewSet, basename="orders")
urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("auth/token/", TokenObtainPairView.as_view()),
    path("auth/token/refresh/", TokenRefreshView.as_view()),
    path("business/", BusinessView.as_view()),
    path("dashboard/summary/", dashboard_summary),
    path("ai/product-copy/", ai_product_copy),
    path("", include(router.urls)),
    path("store/<int:business_id>/", public_store_products),
    path("store/<int:business_id>/checkout/", public_create_order),
]
