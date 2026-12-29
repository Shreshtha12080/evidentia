import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agents import ClaimDraft, DraftReport, _verified_claims
from providers.gemini import GeminiConfigurationError, GeminiProvider, configured_api_key
from research import _study_type, clean_text, make_pico, make_search_query, structured_abstract


class ResearchHelpersTests(unittest.TestCase):
    def test_pico_uses_question_terms_and_marks_missing_comparison(self):
        pico = make_pico("Does metformin reduce cancer risk in type 2 diabetes?")
        self.assertEqual(pico["population"], "type 2 diabetes")
        self.assertEqual(pico["intervention"], "metformin")
        self.assertEqual(pico["outcome"], "cancer risk")
        self.assertIn("Not specified", pico["comparison"])

    def test_search_terms_drop_question_words_without_fabricating_terms(self):
        self.assertEqual(make_search_query("Does metformin reduce cancer risk in type 2 diabetes?"), "metformin AND cancer AND diabetes")

    def test_clean_text_removes_markup_and_normalizes_whitespace(self):
        self.assertEqual(clean_text("<i>Objective:</i>  Review&nbsp;the evidence."), "Objective: Review the evidence.")

    def test_structured_abstract_extracts_labeled_sections(self):
        sections = structured_abstract(
            "OBJECTIVE: Compare treatments. METHODS: Cohort study. RESULTS: No difference. CONCLUSIONS: More work is needed."
        )
        self.assertEqual(sections["objective"], "Compare treatments")
        self.assertEqual(sections["methods"], "Cohort study")
        self.assertEqual(sections["results"], "No difference")
        self.assertEqual(sections["limitations"], "More work is needed")

    def test_generic_publication_type_is_not_reported_as_study_design(self):
        self.assertEqual(_study_type({"pubTypeList": {"pubType": ["Journal Article"]}}), "")
        self.assertEqual(_study_type({"pubTypeList": {"pubType": ["Randomized Controlled Trial"]}}), "Randomized Controlled Trial")

    def test_source_validation_keeps_only_exact_passages_from_known_records(self):
        papers = {"123": {"abstract": "Metformin was associated with lower risk in this cohort."}}
        draft = DraftReport(
            summary="Draft",
            claims=[
                ClaimDraft(
                    source_id="123",
                    claim="The cohort reported an association.",
                    quote="Metformin was associated with lower risk in this cohort.",
                    confidence="Moderate",
                    confidence_reason="Observational design limits causal inference.",
                ),
                ClaimDraft(
                    source_id="999",
                    claim="Unsupported claim.",
                    quote="A quote from an unknown record.",
                    confidence="High",
                    confidence_reason="No source.",
                ),
            ],
            limitations=[],
            gaps=[],
        )
        accepted, rejected = _verified_claims(draft, papers)
        self.assertEqual(len(accepted), 1)
        self.assertEqual(accepted[0]["source_id"], "123")
        self.assertEqual(len(rejected), 1)

    def test_placeholder_api_key_is_not_mistaken_for_a_real_secret(self):
        with patch.dict("os.environ", {"GEMINI_API_KEY": "add_your_key_here"}):
            self.assertEqual(configured_api_key(), "")
            with self.assertRaises(GeminiConfigurationError):
                GeminiProvider()


if __name__ == "__main__":
    unittest.main()
