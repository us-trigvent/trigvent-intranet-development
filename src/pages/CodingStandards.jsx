import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Code2, Loader2, RotateCcw, Save } from "lucide-react";
import RichTextEditor from "../components/announcement/RichTextEditor";
import { useToast } from "../components/ToastProvider";
import {
  fetchCodingStandards,
  updateCodingStandards,
} from "../redux/actions/companySettingsActions";

function getErrorMessage(error) {
  return typeof error === "string" ? error : "Please try again.";
}

function hasContent(value) {
  return value.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim().length > 0;
}

export default function CodingStandards() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [standards, setStandards] = useState("");
  const [savedStandards, setSavedStandards] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchCodingStandards())
      .unwrap()
      .then((response) => {
        const content = response?.data?.standards || "";
        setStandards(content);
        setSavedStandards(content);
      })
      .catch((error) => {
        showToast({
          type: "error",
          title: "Unable to load coding standards",
          message: getErrorMessage(error),
        });
      })
      .finally(() => setLoading(false));
  }, [dispatch, showToast]);

  const handleSave = async () => {
    if (!hasContent(standards)) {
      showToast({
        type: "error",
        title: "Coding standards are required",
        message: "Add the company coding standards before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const response = await dispatch(updateCodingStandards(standards)).unwrap();
      const content = response?.data?.standards || standards;
      setStandards(content);
      setSavedStandards(content);
      showToast({
        type: "success",
        title: "Coding standards saved",
        message: response?.message || "Company coding standards were updated.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to save coding standards",
        message: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span><span className="text-neutral-300">/</span>
        <span>Company Settings</span><span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Coding Standards</span>
      </div>
      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <Code2 size={23} />
          </span>
          Coding Standards
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Maintain the shared coding guidelines for the company.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border-default/80 bg-white shadow-sm">
        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 size={18} className="animate-spin text-brand-teal" /> Loading coding standards...
          </div>
        ) : (
          <>
            <div className="border-b border-border-default px-5 py-5 sm:px-6">
              <h2 className="text-base font-semibold text-brand-navy">Company Guidelines</h2>
              <p className="mt-1 text-sm text-neutral-500">Enter the current standards using the rich-text editor.</p>
            </div>
            <div className="p-5 sm:p-6">
              <RichTextEditor
                value={standards}
                onChange={setStandards}
                error=""
              />
              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStandards(savedStandards)}
                  disabled={saving || standards === savedStandards}
                  className="inline-flex items-center gap-2 rounded-xl border border-border-default px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-surface-subtle disabled:opacity-50"
                >
                  <RotateCcw size={16} /> Reset
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-teal-dark disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {saving ? "Saving..." : "Save Standards"}
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
