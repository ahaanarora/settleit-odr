import urllib.request
import uuid
import json

boundary = "----WebKitFormBoundary" + uuid.uuid4().hex[:16]
content = b"""BEFORE THE DISTRICT CONSUMER COMMISSION, JAIPUR
COMPLAINT NO. CC/892/2024
IN THE MATTER OF:
Suresh Verma ... COMPLAINANT
VERSUS
Flipkart Internet Pvt. Ltd. ... OPPOSITE PARTY
PETITION UNDER SECTION 35 FOR DEFECTIVE GOODS
1. That on 10 March 2024, complainant bought an LED TV for Rs 42,000/-.
2. That on delivery screen was broken. Replacement was refused.
PRAYER:
Refund Rs 42,000/- with interest."""

header = f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="jaipur_dcdrc_complaint.txt"\r\nContent-Type: text/plain\r\n\r\n'.encode()
footer = f'\r\n--{boundary}--\r\n'.encode()
body = header + content + footer

req = urllib.request.Request("http://127.0.0.1:8000/api/v1/dockets/upload", data=body)
req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")

res = json.loads(urllib.request.urlopen(req).read().decode())
print("UPLOAD TEST SUCCESSFUL!")
print("Uploaded File:", res["filename"], f"({res['file_size']} bytes)")
print("Extracted Title:", res["docket"]["title"])
print("Claim Amount: Rs", res["docket"]["claim_amount"])
print("Dispute Type:", res["docket"]["dispute_type"])
print("Grounded Statutory Provisions Found:", len(res["grounded_provisions"]))
