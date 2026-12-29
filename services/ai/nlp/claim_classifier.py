import os
import joblib
from pathlib import Path
from typing import Dict, Any, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score, f1_score

from services.ai.data.generate_dataset import generate_dataset
from services.ai.nlp.hindi_normalizer import build_bilingual_nlp_text

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "claim_classifier.joblib"

CATEGORY_METADATA = {
    "refund": {
        "label": "Refund & Cancellation Dispute",
        "description": "Dispute concerning unissued refunds, unauthorized charges, or cancellation terms.",
        "focus": "Verify transaction timestamps, return tracking receipt, and bank statement debit proof."
    },
    "non_delivery": {
        "label": "Non-Delivery & Fulfillment Failure",
        "description": "Claim regarding goods or consignments paid for but never delivered to recipient.",
        "focus": "Cross-reference courier delivery scan logs, recipient geolocation, and proof-of-delivery signatures."
    },
    "defective_product": {
        "label": "Defective Goods & Product Conformity",
        "description": "Claim involving damaged, non-functional, counterfeit, or substandard merchandise.",
        "focus": "Assess technical inspection reports, photo/video evidence of unboxing, and manufacturer warranty limits."
    },
    "service_quality": {
        "label": "Service Quality & Contract Performance",
        "description": "Dispute over deficient workmanship, missed service milestones, or breach of service level agreements.",
        "focus": "Evaluate agreed scope of work, milestone deliverables, objective defect metrics, and remediation efforts."
    },
    "b2b_invoice": {
        "label": "B2B Commercial Invoice & Milestone Dispute",
        "description": "Commercial conflict regarding unpaid purchase orders, disputed retainers, or contractual rate tables.",
        "focus": "Examine Master Services Agreement, purchase orders, milestone sign-offs, and debit/credit notes."
    }
}

class ClaimClassifier:
    def __init__(self):
        self.pipeline: Pipeline = None
        self._load_or_train()

    def _load_or_train(self):
        if MODEL_PATH.exists():
            try:
                self.pipeline = joblib.load(MODEL_PATH)
                return
            except Exception:
                pass
        
        # Train and save new model
        self.train_and_save()

    def train_and_save(self) -> Dict[str, Any]:
        """Trains TF-IDF + Logistic Regression on synthetic dataset and saves artifact."""
        dataset = generate_dataset(n_per_category=140)
        texts = [x[0] for x in dataset]
        labels = [x[1] for x in dataset]

        X_train, X_test, y_train, y_test = train_test_split(
            texts, labels, test_size=0.2, random_state=42, stratify=labels
        )

        pipeline = Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, max_features=6000, sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=1000, C=8.0, random_state=42))
        ])

        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)

        acc = accuracy_score(y_test, y_pred)
        f1_macro = f1_score(y_test, y_pred, average="macro")
        report = classification_report(y_test, y_pred, output_dict=True)

        MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(pipeline, MODEL_PATH)
        self.pipeline = pipeline

        return {
            "accuracy": float(acc),
            "macro_f1": float(f1_macro),
            "sample_count": len(dataset),
            "report": report
        }

    def predict(self, text: str) -> Dict[str, Any]:
        """Predicts legal category with calibrated confidence scores."""
        if not self.pipeline:
            self._load_or_train()

        # Clean and bridge Hindi/Devanagari terms if present
        cleaned_text = build_bilingual_nlp_text(text.strip())
        if not cleaned_text:
            return {
                "category": "refund",
                "category_label": CATEGORY_METADATA["refund"]["label"],
                "confidence": 0.5,
                "all_scores": {cat: 0.2 for cat in CATEGORY_METADATA},
                "suggested_focus": CATEGORY_METADATA["refund"]["focus"]
            }

        probs = self.pipeline.predict_proba([cleaned_text])[0]
        classes = self.pipeline.classes_
        
        scores = {str(cls): round(float(prob), 4) for cls, prob in zip(classes, probs)}
        top_category = str(max(scores, key=scores.get))
        confidence = scores[top_category]

        meta = CATEGORY_METADATA.get(top_category, CATEGORY_METADATA["refund"])

        return {
            "category": str(top_category),
            "category_label": meta["label"],
            "confidence": round(float(confidence), 3),
            "all_scores": scores,
            "suggested_focus": meta["focus"]
        }

# Global singleton
classifier = ClaimClassifier()
