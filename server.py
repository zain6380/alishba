#!/usr/bin/env python3
"""
Simple HTTP Server for CashFlowX
Run this script to serve the app locally for mobile testing
"""

import http.server
import socketserver
import socket
import webbrowser
import os
import sys

def get_local_ip():
    """Get the local IP address"""
    try:
        # Connect to a remote server to get local IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "localhost"

def main():
    PORT = 8000
    
    # Change to the directory containing this script
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    # Create server
    Handler = http.server.SimpleHTTPRequestHandler
    
    try:
        with socketserver.TCPServer(("", PORT), Handler) as httpd:
            local_ip = get_local_ip()
            
            print("=" * 50)
            print("🚀 CashFlowX Server Started!")
            print("=" * 50)
            print(f"📱 Local Access: http://localhost:{PORT}")
            print(f"🌐 Network Access: http://{local_ip}:{PORT}")
            print("=" * 50)
            print("📋 Mobile Installation:")
            print(f"   1. Connect mobile to same WiFi")
            print(f"   2. Open: http://{local_ip}:{PORT}")
            print(f"   3. Add to Home Screen")
            print("=" * 50)
            print("⏹️  Press Ctrl+C to stop server")
            print("=" * 50)
            
            # Auto-open browser
            try:
                webbrowser.open(f"http://localhost:{PORT}")
            except:
                pass
            
            # Start server
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
        sys.exit(0)
    except OSError as e:
        if e.errno == 48:  # Address already in use
            print(f"❌ Port {PORT} is already in use!")
            print("Try a different port:")
            print(f"python server.py {PORT + 1}")
        else:
            print(f"❌ Error starting server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    # Allow custom port as command line argument
    if len(sys.argv) > 1:
        try:
            PORT = int(sys.argv[1])
        except ValueError:
            print("❌ Invalid port number")
            sys.exit(1)
    
    main()