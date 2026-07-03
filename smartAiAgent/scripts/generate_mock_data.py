import json
import random

# Generate 100+ products with more categories
categories = [
    "Accessories", "Audio", "Office", "Video", "Storage", 
    "Cables", "Networking", "Gaming", "Power", "Lighting",
    "Wearables", "Smart Home", "Peripherals", "Display"
]

product_words = {
    "Accessories": ["Wireless Mouse", "Mechanical Keyboard", "USB-C Hub", "Laptop Stand", "Wireless Charging Pad", "Mouse Pad", "Keyboard Wrist Rest", "USB Flash Drive", "Bluetooth Dongle", "Graphics Tablet"],
    "Audio": ["Noise Cancelling Headphones", "Bluetooth Speaker", "Gaming Headset", "Soundbar", "Studio Monitor Speakers", "Wireless Earbuds", "USB Microphone", "Audio Interface", "Lavalier Mic", "Headphone Stand"],
    "Office": ["Ergonomic Office Chair", "Smart LED Desk Lamp", "Dual Monitor Stand", "Whiteboard", "Desk Organizer", "Foot Rest", "Seat Cushion", "Paper Shredder", "Standing Desk Converter", "Cable Management Tray"],
    "Video": ["Webcam 1080p", "4K Ultra HD Monitor", "Webcam 4K", "Ring Light", "HDMI Switcher", "Capture Card", "Projector", "Green Screen", "Monitor Light Bar", "Tripod Stand"],
    "Storage": ["Portable SSD 1TB", "External HDD 2TB", "microSD Card 128GB", "NAS Enclosure", "M.2 NVMe SSD 500GB", "SATA SSD 2TB", "SD Card Reader", "Hard Drive Docking Station", "CD/DVD Writer", "Protective Case"],
    "Cables": ["USB-C Charging Cable 2m", "HDMI 2.1 Cable 1.5m", "DisplayPort Cable", "Ethernet Cat6 Cable 5m", "Audio Aux Cable", "Lightning Cable 1m", "Power Extension Cord", "Micro-USB Cable", "Thunderbolt 4 Cable", "VGA to HDMI Adapter"],
    "Networking": ["Wi-Fi 6 Router", "Network Switch 8-Port", "Wi-Fi Range Extender", "Ethernet PCIe Card", "Bluetooth USB Adapter", "Powerline Ethernet Adapter", "4G LTE Router", "Mesh Wi-Fi System", "Network Cable Tester", "Patch Panel"],
    "Gaming": ["Mechanical Gaming Keyboard", "RGB Gaming Mouse", "Gaming Controller", "VR Headset Stand", "Gaming Mouse Bungee", "RGB LED Strip Lights", "Console Charging Dock", "Gaming Keypad", "Flight Joystick", "Racing Wheel"],
    "Power": ["Uninterruptible Power Supply (UPS)", "Power Bank 20000mAh", "Surge Protector 6-Outlet", "USB-C Wall Charger 65W", "AAA Rechargeable Batteries", "AA Rechargeable Batteries", "Battery Charger", "Smart Plug", "Travel Adapter", "Solar Charger Panel"],
    "Lighting": ["Smart LED Desk Lamp", "RGB Corner Floor Lamp", "Ring Light with Stand", "Smart Light Bulb", "Under Cabinet Lights", "Sunset Projection Lamp", "RGB Monitor Backlight", "Motion Sensor Night Light", "Portable Video Light", "Disco Party Lights"],
    "Wearables": ["Smart Watch", "Fitness Tracker", "Heart Rate Monitor", "Smart Ring", "GPS Sports Watch", "Smart Glasses", "Wearable Action Camera", "Smart Sleep Mask", "Active Band", "Smart Insoles"],
    "Smart Home": ["Smart Thermostat", "Video Doorbell", "Smart Lock", "Security Camera", "Smart Smoke Detector", "Smart Water Leak Sensor", "Smart Blinds Controller", "Smart Hub", "Smart Garage Door Opener", "Smart Air Purifier"],
    "Peripherals": ["Trackball Mouse", "Vertical Ergonomic Mouse", "Wireless Presenter Pointer", "Numeric Keypad", "External Sound Card", "Drawing Pen Stylus", "Barcode Scanner", "Document Scanner", "Signature Pad", "Smart Card Reader"],
    "Display": ["Portable Monitor 15.6 Inch", "Ultrawide Curved Monitor 34 Inch", "Touchscreen Monitor", "E-Ink Display Module", "Mini Projector Screen", "Monitor Arm Bracket", "Dual Monitor Mount", "Privacy Screen Filter", "Blue Light Screen Protector", "HDMI Extender Receiver"]
}

existing_products = [
  {"name": "Wireless Mouse", "category": "Accessories", "price": 29.99, "currency": "USD", "in_stock": True, "stock_count": 42},
  {"name": "Mechanical Keyboard", "category": "Accessories", "price": 89.99, "currency": "USD", "in_stock": True, "stock_count": 15},
  {"name": "USB-C Hub", "category": "Accessories", "price": 49.99, "currency": "USD", "in_stock": True, "stock_count": 23},
  {"name": "Noise Cancelling Headphones", "category": "Audio", "price": 149.99, "currency": "USD", "in_stock": False, "stock_count": 0},
  {"name": "Laptop Stand", "category": "Office", "price": 39.99, "currency": "USD", "in_stock": True, "stock_count": 31},
  {"name": "Webcam 1080p", "category": "Video", "price": 59.99, "currency": "USD", "in_stock": True, "stock_count": 18},
  {"name": "Portable SSD 1TB", "category": "Storage", "price": 119.99, "currency": "USD", "in_stock": True, "stock_count": 9},
  {"name": "Bluetooth Speaker", "category": "Audio", "price": 74.99, "currency": "USD", "in_stock": False, "stock_count": 0}
]

generated_names = set(p["name"] for p in existing_products)
products = list(existing_products)

# Seed for reproducibility
random.seed(42)

currencies = ["USD", "EUR", "BDT", "INR", "GBP", "CAD", "AUD"]

while len(products) < 120:
    cat = random.choice(categories)
    item = random.choice(product_words[cat])
    modifiers = ["", " Pro", " Plus", " Lite", " Elite", " Mini", " Max", " Ultra", " Classic", " Gaming"]
    mod = random.choice(modifiers)
    full_name = f"{item}{mod}".strip()
    if full_name not in generated_names:
        generated_names.add(full_name)
        
        # Determine currency and corresponding randomized price range
        curr = random.choice(currencies)
        if curr == "BDT":
            price = round(random.uniform(500, 15000), 2)
        elif curr == "INR":
            price = round(random.uniform(300, 10000), 2)
        else:
            price = round(random.uniform(9.99, 499.99), 2)
            
        stock_count = random.randint(0, 150)
        in_stock = stock_count > 0
        products.append({
            "name": full_name,
            "category": cat,
            "price": price,
            "currency": curr,
            "in_stock": in_stock,
            "stock_count": stock_count
        })

# Generate 100+ orders
first_names = ["Anthi", "Sarah", "John", "Maya", "Liam", "Fatima", "Emma", "David", "Sofia", "Hiroshi", "Alex", "James", "Elena", "Omar", "Yuki", "Chloe", "Marcus", "Aria", "Zayn", "Nisha"]
last_names = ["Singh", "Ahmed", "Carter", "Rahman", "Smith", "Begum", "Watson", "Miller", "Rossi", "Tanaka", "Jones", "Brown", "Vasiliev", "Al Fayed", "Sato", "Dupont", "Silva", "Kim", "Patel", "Sharma"]
statuses = ["Shipped", "Processing", "Delivered", "Out for Delivery", "Delayed", "Cancelled"]
carriers = ["DHL", "FedEx", "UPS", "USPS", "Aramex", "N/A"]

existing_orders = [
  {"order_id": "ORD001", "customer_name": "Anthi Kumar Singh", "status": "Shipped", "estimated_delivery": "2026-07-05", "carrier": "DHL", "tracking_number": "DHL-983745"},
  {"order_id": "ORD002", "customer_name": "Sarah Ahmed", "status": "Processing", "estimated_delivery": "2026-07-08", "carrier": "FedEx", "tracking_number": "FDX-441209"},
  {"order_id": "ORD003", "customer_name": "John Carter", "status": "Delivered", "estimated_delivery": "2026-06-29", "carrier": "UPS", "tracking_number": "UPS-673810"},
  {"order_id": "ORD004", "customer_name": "Maya Rahman", "status": "Out for Delivery", "estimated_delivery": "2026-07-01", "carrier": "DHL", "tracking_number": "DHL-112908"},
  {"order_id": "ORD005", "customer_name": "Liam Smith", "status": "Delayed", "estimated_delivery": "2026-07-10", "carrier": "USPS", "tracking_number": "USPS-550193"}
]

orders = list(existing_orders)
for i in range(6, 115):
    order_id = f"ORD{i:03d}"
    cust_name = f"{random.choice(first_names)} {random.choice(last_names)}"
    status = random.choice(statuses)
    
    if status == "Cancelled":
        est_del = "N/A"
        carrier = "N/A"
        tracking = "N/A"
    else:
        day = random.randint(1, 28)
        est_del = f"2026-07-{day:02d}"
        carrier = random.choice(carriers[:-1])
        tracking = f"{carrier}-{random.randint(100000, 999999)}"
        
    orders.append({
        "order_id": order_id,
        "customer_name": cust_name,
        "status": status,
        "estimated_delivery": est_del,
        "carrier": carrier,
        "tracking_number": tracking
    })

# Write files
with open("s:/Anthic kumar singh/smartAiChatBot/smartAiAgent/data/products.json", "w", encoding="utf-8") as f:
    json.dump(products, f, indent=2, ensure_ascii=False)

with open("s:/Anthic kumar singh/smartAiChatBot/smartAiAgent/data/orders.json", "w", encoding="utf-8") as f:
    json.dump(orders, f, indent=2, ensure_ascii=False)

print("Mock files populated successfully with 100+ items each, including multi-currency and new categories.")
