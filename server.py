from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import threading

class DataHandler(BaseHTTPRequestHandler):
    # Allow browser requests from local HTML files (CORS preflight)
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    # Receive the POST data from JavaScript
    def do_POST(self):
        content_length = int(self.headers.get("Content-Length", 0))
        raw_data = self.rfile.read(content_length)
        data = json.loads(raw_data.decode("utf-8"))

        # --- YOUR PYTHON LOGIC HERE ---
        print("Button clicked! Received data:", data)

        # Send confirmation back to JavaScript
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"status": "ok"}).encode("utf-8"))

    # Optional: Silence default terminal request logs
    def log_message(self, format, *args):
        pass

def start_listener():
    server = HTTPServer(("127.0.0.1", 8000), DataHandler)
    print("Listening for HTML button clicks on port 8000...")
    server.serve_forever()

# Run the listener in a background thread so your main script can keep doing other work
threading.Thread(target=start_listener, daemon=True).start()

# --- YOUR MAIN RUNNING SCRIPT LOOP ---
try:
    while True:
        pass
except KeyboardInterrupt:
    print("Stopping script.")
