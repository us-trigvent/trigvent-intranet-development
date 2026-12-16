import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import {
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  UploadCloud,
} from "lucide-react";
import { useToast } from "../components/ToastProvider";
import {
  fetchPolicyDocument,
  fetchPolicyDocuments,
  uploadPolicyDocument,
} from "../redux/actions/companySettingsActions";

const policyTypes = [
  { type: "induction-manual", title: "Induction Manual" },
  { type: "holidays", title: "Holidays" },
];

function getErrorMessage(error) {
  return typeof error === "string" ? error : "Please try again.";
}

function formatSize(bytes) {
  if (!Number.isFinite(Number(bytes)) || Number(bytes) <= 0) return "Size unavailable";
  return `${(Number(bytes) / 1024 / 1024).toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return "Not uploaded";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not uploaded"
    : date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default function PolicyDocuments() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingType, setRefreshingType] = useState(null);
  const [uploadingType, setUploadingType] = useState(null);
  const inputRefs = useRef({});

  const loadDocuments = useCallback(async () => {
    try {
      const response = await dispatch(fetchPolicyDocuments()).unwrap();
      setDocuments(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to load policy documents",
        message: getErrorMessage(error),
      });
    } finally {
      setLoading(false);
    }
  }, [dispatch, showToast]);

  useEffect(() => {
    // The effect starts the API request; its async completion updates the view state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDocuments();
  }, [loadDocuments]);

  const refreshDocument = async (type) => {
    setRefreshingType(type);
    try {
      const response = await dispatch(fetchPolicyDocument(type)).unwrap();
      const document = response?.data;
      if (document) {
        setDocuments((current) => current.map((item) =>
          item.type === type ? document : item,
        ));
      }
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to refresh document",
        message: getErrorMessage(error),
      });
    } finally {
      setRefreshingType(null);
    }
  };

  const handleUpload = async (type, file) => {
    if (!file) return;
    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      showToast({
        type: "error",
        title: "Invalid file type",
        message: "Choose a PDF file.",
      });
      return;
    }
    if (file.size > 3000 * 1024) {
      showToast({
        type: "error",
        title: "File is too large",
        message: "Policy PDFs must be under 3000 KB.",
      });
      return;
    }

    setUploadingType(type);
    try {
      const response = await dispatch(uploadPolicyDocument({ type, file })).unwrap();
      await loadDocuments();
      showToast({
        type: "success",
        title: "Policy document uploaded",
        message: response?.message || "The document was uploaded successfully.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Unable to upload policy document",
        message: getErrorMessage(error),
      });
    } finally {
      setUploadingType(null);
      if (inputRefs.current[type]) inputRefs.current[type].value = "";
    }
  };

  return (
    <main className="min-h-screen bg-page px-4 pb-8 pt-20 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
        <span>Trigvent</span><span className="text-neutral-300">/</span>
        <span>Company Settings</span><span className="text-neutral-300">/</span>
        <span className="text-brand-teal">Policy Documents</span>
      </div>
      <header className="mb-6">
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
            <FileText size={23} />
          </span>
          Policy Documents
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Manage the company induction manual and holiday policy PDFs.
        </p>
      </header>

      {loading ? (
        <div className="flex min-h-48 items-center justify-center gap-2 rounded-2xl border border-border-default bg-white text-sm text-neutral-500">
          <Loader2 size={18} className="animate-spin text-brand-teal" /> Loading policy documents...
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {policyTypes.map(({ type, title }) => {
            const document = documents.find((item) => item.type === type);
            const uploading = uploadingType === type;
            const refreshing = refreshingType === type;
            return (
              <section key={type} className="rounded-2xl border border-border-default/80 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
                      <FileText size={21} />
                    </span>
                    <div>
                      <h2 className="font-semibold text-brand-navy">{document?.title || title}</h2>
                      <p className="mt-1 text-xs text-neutral-500">{document?.filename || "PDF not uploaded"}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    document?.exists ? "bg-success-soft text-success-dark" : "bg-neutral-100 text-neutral-500"
                  }`}>
                    {document?.exists ? "Available" : "Missing"}
                  </span>
                </div>

                <dl className="mt-5 grid gap-3 border-t border-border-default pt-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-neutral-500">Last updated</dt>
                    <dd className="mt-1 font-medium text-text-secondary">{formatDate(document?.last_modified)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-neutral-500">File size</dt>
                    <dd className="mt-1 font-medium text-text-secondary">{formatSize(document?.size)}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-2">
                  {document?.exists && document.url && (
                    <a
                      href={document.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-brand-teal/30 px-3.5 py-2.5 text-sm font-semibold text-brand-teal hover:bg-brand-teal-soft"
                    >
                      <ExternalLink size={16} /> View PDF
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => refreshDocument(type)}
                    disabled={refreshing || uploading}
                    className="inline-flex items-center gap-2 rounded-xl border border-border-default px-3.5 py-2.5 text-sm font-medium text-text-secondary hover:bg-surface-subtle disabled:opacity-50"
                  >
                    {refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => inputRefs.current[type]?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-brand-teal-dark disabled:opacity-50"
                  >
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
                    {uploading ? "Uploading..." : "Upload PDF"}
                  </button>
                  <input
                    ref={(element) => { inputRefs.current[type] = element; }}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(event) => handleUpload(type, event.target.files?.[0])}
                  />
                </div>
                <p className="mt-3 text-xs text-neutral-500">PDF only, maximum 3000 KB.</p>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
