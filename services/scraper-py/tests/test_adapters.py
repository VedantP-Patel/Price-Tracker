from fastapi.testclient import TestClient
from app.adapters.amazon import AmazonAdapter
from app.adapters.flipkart import FlipkartAdapter
from app.adapters.croma import CromaAdapter
from app.adapters.reliance import RelianceDigitalAdapter
from app.adapters.brand_store import BrandStoreAdapter
from app.main import app
from app.security import detect_platform


def test_domain_boundary_prevents_ssrf_suffix_spoofing():
    assert detect_platform("https://www.amazon.in/dp/B09XS7JWHH") == "amazon"
    assert detect_platform("https://evil-amazon.in/dp/B09XS7JWHH") is None
    assert detect_platform("https://flipkart.com.attacker.com/p/itm123") is None
    assert detect_platform("https://www.reliancedigital.in/product/xyz") == "reliancedigital"


def test_amazon_adapter_extracts_price_mrp_and_asin():
    html = """
    <html>
      <head><title>Sony WH-1000XM5</title></head>
      <body>
        <span id="productTitle">Sony WH-1000XM5 Wireless Headphones</span>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="priceToPay"><span class="a-offscreen">₹24,989.00</span></span>
          <span class="basisPrice"><span class="a-offscreen">₹34,990.00</span></span>
        </div>
        <div id="availability"><span>In stock</span></div>
        <img id="landingImage" data-old-hires="https://m.media-amazon.com/images/I/test.jpg" />
      </body>
    </html>
    """
    adapter = AmazonAdapter()
    res = adapter.scrape_html(html, "https://www.amazon.in/dp/b09xs7jwhh?tag=junk")
    assert res.title == "Sony WH-1000XM5 Wireless Headphones"
    assert res.current_price == 24989.0
    assert res.original_price == 34990.0
    assert res.external_id == "B09XS7JWHH"
    assert res.canonical_url == "https://www.amazon.in/dp/B09XS7JWHH"
    assert res.availability == "IN_STOCK"


def test_flipkart_adapter_prefers_hydration_json_over_obfuscated_dom():
    html = """
    <html>
      <body>
        <h1 class="VU-ZEz">Apple iPhone 15 (Blue, 128 GB)</h1>
        <script>
          window.__INITIAL_STATE__ = {
            "pageDataV4": {
              "pricing": {
                "finalPrice": {"decimalValue": "65499"},
                "mrp": {"decimalValue": "79900"}
              }
            }
          };
        </script>
      </body>
    </html>
    """
    adapter = FlipkartAdapter()
    res = adapter.scrape_html(html, "https://www.flipkart.com/apple-iphone-15/p/itm123?pid=MOBGTAGPAQNVFZZY")
    assert res.title == "Apple iPhone 15 (Blue, 128 GB)"
    assert res.current_price == 65499.0
    assert res.original_price == 79900.0
    assert res.external_id == "MOBGTAGPAQNVFZZY"
    assert res.extraction_method == "flipkart-hydration"


def test_croma_next_data_and_json_ld_graph():
    html = """
    <html>
      <head>
        <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@graph": [
              {"@type": "WebPage", "name": "Croma"},
              {
                "@type": "Product",
                "name": "LG C3 OLED 55-inch",
                "offers": {
                  "@type": "Offer",
                  "price": "109990",
                  "priceCurrency": "INR",
                  "availability": "https://schema.org/InStock"
                }
              }
            ]
          }
        </script>
      </head>
      <body><h1>LG C3 OLED 55-inch</h1></body>
    </html>
    """
    adapter = CromaAdapter()
    res = adapter.scrape_html(html, "https://www.croma.com/lg-oled/p/12345")
    assert res.current_price == 109990.0
    assert res.availability == "IN_STOCK"
    assert res.extraction_method == "json-ld"


def test_reliance_digital_and_brand_store_dom():
    rel_html = """
    <html><body>
      <h1 class="pdp__title">Samsung Galaxy S24 Ultra</h1>
      <div class="pdp__offerPrice">₹1,19,999</div>
      <div class="pdp__mrpPrice">₹1,34,999</div>
    </body></html>
    """
    rel = RelianceDigitalAdapter().scrape_html(rel_html, "https://www.reliancedigital.in/samsung-s24/p/494352")
    assert rel.current_price == 119999.0
    assert rel.original_price == 134999.0

    apple_html = """
    <html><body>
      <h1 class="rf-pdp-title">MacBook Air M3</h1>
      <span class="rc-prices-fullprice">₹1,14,900</span>
    </body></html>
    """
    brand = BrandStoreAdapter().scrape_html(apple_html, "https://www.apple.com/in/shop/buy-mac/macbook-air")
    assert brand.current_price == 114900.0
    assert brand.currency == "INR"


def test_health_endpoint_reports_engine_and_platforms():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "amazon" in data["platforms"]
    assert "flipkart" in data["platforms"]
