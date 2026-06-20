from playwright.sync_api import sync_playwright
import time

def verify():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 800})

        page.goto("http://localhost:5173")
        time.sleep(3)

        page.mouse.move(640, 400)
        time.sleep(0.5)
        page.screenshot(path="verification_hover.png")

        browser.close()

if __name__ == "__main__":
    verify()
