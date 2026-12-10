from app.adapters.amazon import AmazonAdapter
from app.adapters.base import BaseAdapter
from app.adapters.brand_store import BrandStoreAdapter
from app.adapters.croma import CromaAdapter
from app.adapters.flipkart import FlipkartAdapter
from app.adapters.reliance import RelianceDigitalAdapter

ADAPTERS: list[BaseAdapter] = [
    AmazonAdapter(),
    FlipkartAdapter(),
    CromaAdapter(),
    RelianceDigitalAdapter(),
    BrandStoreAdapter(),
]

__all__ = ["ADAPTERS", "BaseAdapter"]
