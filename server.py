from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import threading
import os
import anthropic

# Use Claude if an API key is set, otherwise run in dummy mode
if os.environ.get("ANTHROPIC_API_KEY"):
    client = anthropic.Anthropic()
    print("Claude mode: using your API key")
else:
    client = None
    print("DUMMY MODE: no API key found, using pre-written reports")

# Function for entering "dummy" mode, simply lists vulnerable nodes
def make_dummy_story(data):
    if len(data["principlesOff"]) == 0:
        return "RedWarden Hacker. Every design principle was active, so every door was locked. Attack failed."

    story = "RedWarden Hacker (dummy mode). These principles were turned off: "
    story += ", ".join(data["principlesOff"]) + ".\n\n"

    for connection in data["connections"]:
        if data["connections"][connection] == 0:
            story += "I broke through the connection from " + connection + ".\n"

    story += "\nI stole the data from every system I reached."
    return story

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
        
        # Prompt instructions for Claude
        prompt = (
            "You are a a redhat hacker with the name RedWarden. Make up a short attack story against this "
            "fictional company network. The security design principles that are turned OFF are: "
            + str(data["principlesOff"])
            + ". Each connection is 1 if it is secure and 0 if it is vulnerable: "
            + str(data["connections"])
            + ". Each connection is protected by these principles: "
            + str(data["guardedBy"])
            + ". Only attack through the vulnerable connections. For each step, only blame a principle "
            "that is both turned off and protects that connection. End by saying what was stolen. "
            "Write in plain text with no markdown and no real hacking commands."
            "Keep the story to about 200 words.")

        # Dummy mode: use dummy function else: Send prompt to Claude
        if client is None:
            story = make_dummy_story(data)
        else:
            message = client.messages.create(
            model="claude-sonnet-5-5",
            max_tokens=5000,
            messages=[{"role": "user", "content": prompt}]
            )

            # Return story from claude
            story = ""
            for block in message.content:
                if block.type == "text":
                    story += block.text

        # Send confirmation back to JavaScript / Send Claudes report to JavaScript
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"status": "ok", "story": story}).encode("utf-8"))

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
