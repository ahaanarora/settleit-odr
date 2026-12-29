"""
Synthetic Labeled Dataset Generator for SettleIt ODR Claim Classification
Generates 350+ realistic dispute examples across 5 standard legal categories:
1. refund
2. non_delivery
3. defective_product
4. service_quality
5. b2b_invoice
"""

import random
from typing import List, Tuple

REFUND_TEMPLATES = [
    "I cancelled order #{oid} on {date} within 10 minutes of placing it, but your company still charged my credit card ₹{amount} and refused to process the promised instant refund.",
    "Returned the item back to the merchant via courier on {date} with tracking {oid}. The seller received the return 8 days ago but has still not credited the ₹{amount} refund to my bank account.",
    "I was charged twice for the same transaction #{oid} amounting to ₹{amount}. I sent proof of the dual bank debit, but customer care closed the ticket without issuing my duplicate refund.",
    "Requested a full refund of ₹{amount} for subscription #{oid} which was renewed automatically without prior email notification or consent.",
    "The airline cancelled our flight on {date} due to operational reasons. The booking portal #{oid} refuses to refund ₹{amount}, offering only an expiring travel voucher which I declined.",
    "I returned the unopened leather jacket under your 14-day return policy. Receipt #{oid} confirms return, yet seller claims refund of ₹{amount} cannot be processed due to system error.",
    "Hotel booking #{oid} was cancelled 5 days before check-in according to free cancellation terms. The hotel owner still deducted ₹{amount} and will not respond to calls.",
    "I paid ₹{amount} deposit for equipment rental #{oid}. The equipment was returned in pristine condition on {date}, but the store owner has kept my security deposit for 3 weeks.",
    "Gym membership #{oid} had a 7-day money-back guarantee. I requested cancellation on day 3, but the branch manager is stalling the refund of ₹{amount}.",
    "Purchased concert ticket #{oid} for ₹{amount}. The organizer postponed the event indefinitely, but the ticketing platform refuses to grant cash refunds as mandated.",
    "I was double charged ₹{amount} on order #{oid} on {date}. My UPI bank statement confirms two debits for a single order, yet no refund was issued.",
    "Flight booking #{oid} was cancelled by the carrier due to fog. I demand full cash refund of ₹{amount} to bank account rather than an expiring credit shell.",
    "Duplicate billing of ₹{amount} occurred while paying for order #{oid} on {date}. Customer support ignored my chargeback and refund request.",
    "Order #{oid} was cancelled before dispatch on {date}, yet ₹{amount} was deducted and never refunded back to my original payment method."
]

NON_DELIVERY_TEMPLATES = [
    "Ordered a laptop #{oid} on {date} for ₹{amount}. The courier tracking shows 'Delivered to resident' but no package was ever received, and building CCTV proves no delivery driver arrived.",
    "Paid ₹{amount} for festival gift hampers #{oid} to be delivered on {date}. It has been 14 days past the delivery deadline, tracking is stuck at warehouse, and the items never arrived.",
    "Shipment #{oid} valued at ₹{amount} has been in transit for over a month. BlueDart confirmed the parcel was lost at their sorting hub, but the seller refuses to resend or settle.",
    "I purchased designer clothes worth ₹{amount} under order #{oid}. After waiting 3 weeks, seller claims courier lost package and tells me to pursue the courier myself.",
    "Placed order #{oid} for medical supplies totaling ₹{amount} on {date}. Delivery was marked completed, but the delivery executive admitted handing it to an unknown neighbor down the street.",
    "Ordered furniture set #{oid} costing ₹{amount} with promised 48-hour delivery. 25 days later, the seller does not pick up calls and the dispatch team says truck never left depot.",
    "My international order #{oid} worth ${amount} was never dispatched by the merchant despite taking my money on {date}. Merchant has gone completely unresponsive.",
    "Tracking for consignment #{oid} has shown 'Out for delivery' since {date}. Neither the delivery partner nor the retail merchant will confirm where my ₹{amount} order is.",
    "Ordered groceries worth ₹{amount} via express 2-hour service #{oid}. The driver marked delivery complete without arriving, leaving my family without supplies.",
    "B2C retail purchase #{oid} of ₹{amount} was supposed to arrive before our company exhibition. Package never arrived, causing severe disruption and direct financial loss.",
    "Ordered an HP laptop on order #{oid} for ₹{amount}, but an obsolete wrong item was delivered instead and seller marked the parcel closed.",
    "Booked consignment #{oid} worth ₹{amount} on {date} which never reached my address even after 30 days despite full prepaid payment."
]

DEFECTIVE_PRODUCT_TEMPLATES = [
    "Received television model #{oid} costing ₹{amount} on {date}. Upon unboxing, the LED screen was completely cracked and the unit sparked when plugged in.",
    "The washing machine #{oid} priced at ₹{amount} leaked water on its first wash cycle and damaged our kitchen floor. Technician inspected and confirmed a factory manufacturing defect.",
    "Purchased wireless noise-cancelling headphones #{oid} for ₹{amount}. The left earbud has zero audio output and the bluetooth disconnects every 2 minutes right out of the box.",
    "The ergonomic office chair #{oid} broke at the hydraulic cylinder on day 4 of normal use. Seller refuses warranty replacement for this ₹{amount} purchase.",
    "Received an expensive designer handbag #{oid} costing ₹{amount} that arrived with broken stitching, peeled faux leather, and a jammed zipper.",
    "The air conditioner unit #{oid} purchased for ₹{amount} on {date} blows room temperature air. Two service visits could not fix the leaking refrigerant coil.",
    "Smartphone #{oid} worth ₹{amount} reboots continuously into a bootloop and overheats to dangerous temperatures within 5 minutes of charging.",
    "Ordered car battery #{oid} for ₹{amount}. The battery voltage tested below 9V out of the box and failed to hold any charge, leaving vehicle stranded.",
    "Electric scooter #{oid} costing ₹{amount} exhibited sudden throttle failure and brake squeal on week 1. Authorized service center refuses to acknowledge the latent motor defect.",
    "Bought high-end blender #{oid} for ₹{amount}. On first use blending soft fruits, the motor emitted smoke and seized permanently.",
    "Purchased gaming laptop #{oid} for ₹{amount} which suffered thermal shutdown and motherboard defect within 4 days; authorized service center issued DOA job card.",
    "Unboxed brand-new tablet #{oid} worth ₹{amount} and found dead pixels, hardware fault, and swollen battery on first boot under product liability."
]

SERVICE_QUALITY_TEMPLATES = [
    "Hired home interior contractor for modular kitchen under agreement #{oid} for ₹{amount}. The finished cabinets are misaligned, cabinet doors do not shut, and materials used were cheap particle board instead of waterproof marine ply.",
    "Contracted digital marketing agency on {date} for ₹{amount} under milestone #{oid}. They failed to deliver promised SEO deliverables, published AI-gibberish blog posts with factual errors, and missed all target KPIs.",
    "Booked wedding catering service #{oid} for ₹{amount}. The food arrived 3 hours late, half the menu dishes were missing, and several guests reported severe food poisoning from spoiled dairy.",
    "Paid software freelance consultant ₹{amount} for mobile app development #{oid}. The code delivered was plagiarized from a public repository, buggy, and completely crashed on iOS.",
    "Vehicle repair center charged ₹{amount} on job sheet #{oid} to overhaul transmission. 20km after driving away, the gearbox seized on the highway, proving the work was never done properly.",
    "Event management firm contracted under #{oid} for ₹{amount} failed to secure the banquet venue booking on {date}, forcing cancellation of our annual corporate awards.",
    "Architectural consultant charged ₹{amount} on invoice #{oid} but submitted structural blueprints that violated local municipal bylaws and were promptly rejected by the civic body.",
    "Paid air duct cleaning company ₹{amount} under invoice #{oid}. Their crew damaged the living room ceiling plaster and left black soot throughout the bedroom.",
    "Cloud infrastructure migration service #{oid} billed ₹{amount} but caused 18 hours of unscheduled production database downtime due to gross technician negligence.",
    "Commercial photography studio #{oid} charged ₹{amount} for product shoot on {date}. The photographs were completely out of focus, poorly lit, and unusable for our e-commerce catalog."
]

B2B_INVOICE_TEMPLATES = [
    "Our enterprise supplied industrial valves worth ₹{amount} under purchase order #{oid} on {date}. Payment was due net-30 on {date}, but the client accounts department has refused payment citing unsubstantiated internal budget freezes.",
    "Dispute regarding Invoice #{oid} for ₹{amount} issued by logistics vendor. The rate charged exceeds our master service agreement contract table by 35% without prior fuel surcharge notification.",
    "We delivered 500 units of custom packaging boxes under PO #{oid} totaling ₹{amount}. Buyer accepted delivery and warehouse inspection on {date} but is now withholding 60% of the milestone balance.",
    "Consulting services invoice #{oid} for ₹{amount} has been outstanding for 90 days. The corporate client signed timesheets on {date} but now disputes billing hours retroactively.",
    "B2B raw material supply invoice #{oid} amounting to ₹{amount} remains unpaid. Buyer claims slight packaging discoloration on outer cardboard as an excuse to avoid settling the entire cargo bill.",
    "Vendor issued duplicate billing on invoice #{oid} totaling ₹{amount} for software server maintenance that was already covered under our annual retainer agreement.",
    "Subcontractor agreement #{oid} milestone payment of ₹{amount} is withheld by the principal contractor despite final client sign-off and municipal occupancy certificate issued on {date}.",
    "Disputed freight demurrage charges of ₹{amount} on bill #{oid}. The port container delay was solely caused by carrier's documentation error, not our clearing agent.",
    "We provided legal and financial compliance advisory services under engagement letter #{oid} valued at ₹{amount}. The startup client received all audit filings but refuses to pay the closing retainer.",
    "Wholesale textile supply dispute for invoice #{oid} amounting to ₹{amount}. Buyer processed payment of only half the invoice without providing a debit note or formal defect notification within the contractual 7-day inspection window."
]

def generate_dataset(n_per_category: int = 75) -> List[Tuple[str, str]]:
    """Generates a diverse synthetic dataset of dispute text and category labels."""
    dataset = []
    
    categories = [
        ("refund", REFUND_TEMPLATES),
        ("non_delivery", NON_DELIVERY_TEMPLATES),
        ("defective_product", DEFECTIVE_PRODUCT_TEMPLATES),
        ("service_quality", SERVICE_QUALITY_TEMPLATES),
        ("b2b_invoice", B2B_INVOICE_TEMPLATES)
    ]
    
    dates = ["12 Oct 2026", "24 Sep 2026", "3 Nov 2026", "15 Aug 2026", "10 Jan 2026", "28 Feb 2026", "5 May 2026", "19 Jul 2026", "last Monday", "yesterday"]
    amounts = [1500, 3499, 7800, 12500, 24999, 45000, 85000, 120000, 250000, 480000, 650, 2200]
    
    random.seed(42)

    for cat_name, templates in categories:
        count = 0
        while count < n_per_category:
            tmpl = templates[count % len(templates)]
            oid = f"{random.choice(['OD', 'INV', 'ORD', 'SET', 'TXN'])}-{random.randint(10000, 99999)}"
            dt = random.choice(dates)
            amt = random.choice(amounts)
            
            # Format text
            text = tmpl.format(oid=oid, date=dt, amount=f"{amt:,}")
            
            # Add subtle variations
            prefix = random.choice([
                "",
                "Urgent legal grievance: ",
                "Formal dispute notice: ",
                "To the dispute resolution panel: ",
                "Customer complaint regarding transaction: ",
                "Breach of contract report: "
            ])
            suffix = random.choice([
                "",
                " Please resolve this matter immediately.",
                " Requesting immediate intervention and binding settlement.",
                " I have all documented proofs and bank statements ready.",
                " Full compensation and interest for delay requested."
            ])
            final_text = prefix + text + suffix
            dataset.append((final_text, cat_name))
            count += 1

    return dataset
