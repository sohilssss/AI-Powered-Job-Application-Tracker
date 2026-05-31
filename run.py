import os
import sys
import subprocess
import time
import threading

def run_backend():
    print("[LOG] Starting FastAPI Backend on http://localhost:8000...")
    # Determine the python command (uses active environment interpreter if run from there)
    py_cmd = sys.executable or "python"
    
    # Path to main app uvicorn load
    cmd = [py_cmd, "-m", "uvicorn", "backend.app.main:app", "--port", "8000", "--reload"]
    try:
        subprocess.run(cmd, check=True)
    except KeyboardInterrupt:
        pass
    except Exception as e:
        print(f"[ERROR] Failed to start backend: {e}")

def run_frontend():
    print("[LOG] Starting React Frontend on http://localhost:5173...")
    # Change current working directory to frontend directory
    fe_dir = os.path.join(os.path.dirname(__file__), "frontend")
    
    # Run npm run dev using shell=True since npm is a cmd script on Windows
    try:
        subprocess.run("npm run dev", shell=True, cwd=fe_dir, check=True)
    except KeyboardInterrupt:
        pass
    except Exception as e:
        print(f"[ERROR] Failed to start frontend: {e}")

if __name__ == "__main__":
    print("=================================================================")
    print("      AI-POWERED JOB APPLICATION TRACKER - LAUNCHPAD      ")
    print("=================================================================")
    
    # Create threads for concurrent processes
    backend_thread = threading.Thread(target=run_backend, daemon=True)
    frontend_thread = threading.Thread(target=run_frontend, daemon=True)
    
    # Launch servers
    backend_thread.start()
    time.sleep(2)  # Give backend a moment to bind to port 8000 first
    frontend_thread.start()
    
    print("\n[SUCCESS] Both servers are spinning up in the background!")
    print("-> Frontend: http://localhost:5173")
    print("-> Backend API: http://localhost:8000")
    print("-> Interactive Swagger Docs: http://localhost:8000/docs")
    print("Press Ctrl+C to stop both servers at once.\n")
    
    try:
        # Keep main thread alive to monitor keyboard interrupt
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[LOG] Shutting down servers. Good luck with your job hunt!")
        sys.exit(0)
