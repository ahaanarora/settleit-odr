import os
import random
from typing import Dict, Any, List

DISCLAIMER_TEXT = "Antigravity AI Mediation Assistant provides algorithmic decision support and negotiation scaffolding, not formal legal advice. Human mediators and both participating parties retain full authority to accept, modify, or reject these suggestions."

def generate_mediator_opening(case_title: str, initiator_name: str, respondent_name: str, category: str) -> str:
    templates = [
        f"Welcome {initiator_name} and {respondent_name}. I am your AI Mediation Assistant on the SettleIt platform. My purpose is to help both of you explore a fair, balanced, and rapid resolution regarding '{case_title}'. We operate under an explainable, human-supervised process where every proposal is transparently calculated and subject to your mutual agreement or human mediator review. Let's begin by reviewing the core points of agreement.",
        f"Hello {initiator_name} and {respondent_name}. Thank you for convening in this SettleIt Case Room. I have synthesized the initial statements regarding '{case_title}'. Dispute resolution works best when both parties focus on practical, forward-looking remedies. I am here to facilitate constructive communication and present objective settlement options grounded in commercial fairness standards.",
        f"Greetings {initiator_name} and {respondent_name}. Welcome to your collaborative dispute resolution room. As an AI mediation assistant, I analyze claims impartially, calculate mutual utilities, and propose transparent pathways to closure. You are in total control: any proposal can be accepted, countered, or escalated to a senior human mediator at any time."
    ]
    return random.choice(templates)

def generate_proposal_introduction(proposal_title: str, fairness_score: float, amount_str: str) -> str:
    templates = [
        f"Based on our Nash-bargaining utility analysis and documentary evidence weights, I have generated a candidate proposal: **{proposal_title}** ({amount_str}), achieving an estimated fairness rating of {fairness_score}/100. Please review the detailed reasoning breakdown in your Settlement Panel.",
        f"To help bridge the gap, I propose we consider **{proposal_title}** ({amount_str}), with a fairness index of {fairness_score}%. This option seeks to minimize litigation friction while respecting both sides' core interests.",
        f"Here is a balanced settlement framework: **{proposal_title}** valued at {amount_str}. Our model assesses this option at a {fairness_score}% fairness score. You can click 'Explain this' in the panel to inspect each underlying reasoning step."
    ]
    return random.choice(templates)

def generate_escalation_announcement(from_tier: str, to_tier: str, reason: str) -> str:
    return (
        f"Notice: This dispute has escalated from the **{from_tier.capitalize()}** tier to the **{to_tier.capitalize()}** tier. "
        f"Reason provided: \"{reason}\". "
        f"A certified human mediator has been assigned to supervise the room and review existing submissions."
    )

def generate_resolution_announcement(settlement_title: str, amount_str: str) -> str:
    return (
        f"Congratulations to both parties. Agreement has been reached on **{settlement_title}** ({amount_str}). "
        f"The terms have been permanently committed to our cryptographic audit ledger. Both parties will receive an official settlement memorandum."
    )
