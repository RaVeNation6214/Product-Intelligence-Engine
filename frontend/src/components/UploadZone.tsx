"use client";
import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, CheckCircle, XCircle, Loader2, X } from "lucide-react";
import { feedback as feedbackApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Props {
  projectId: string;
  onSuccess?: (count: number) => void;
}

interface FileStatus {
  file: File;
  status: "pending" | "uploading" | "success" | "error";
  message?: string;
  count?: number;
}

const ACCEPTED = {
  "application/pdf": [".pdf"],
  "text/plain": [".txt"],
  "text/csv": [".csv"],
  "application/json": [".json"],
};

export default function UploadZone({ projectId, onSuccess }: Props) {
  const [files, setFiles] = useState<FileStatus[]>([]);
  const [sourceType, setSourceType] = useState("transcript");

  const onDrop = useCallback((accepted: File[]) => {
    const newFiles: FileStatus[] = accepted.map((f) => ({
      file: f,
      status: "pending",
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 10 * 1024 * 1024,
  });

  const uploadAll = async () => {
    const pending = files.filter((f) => f.status === "pending");
    for (const fileStatus of pending) {
      setFiles((prev) =>
        prev.map((f) => f.file === fileStatus.file ? { ...f, status: "uploading" } : f)
      );
      try {
        const entries = await feedbackApi.upload(projectId, fileStatus.file, sourceType);
        setFiles((prev) =>
          prev.map((f) =>
            f.file === fileStatus.file
              ? { ...f, status: "success", count: entries.length, message: `${entries.length} entries ingested` }
              : f
          )
        );
        onSuccess?.(entries.length);
      } catch (e: unknown) {
        const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Upload failed";
        setFiles((prev) =>
          prev.map((f) =>
            f.file === fileStatus.file ? { ...f, status: "error", message: msg } : f
          )
        );
      }
    }
  };

  const removeFile = (file: File) => {
    setFiles((prev) => prev.filter((f) => f.file !== file));
  };

  const hasPending = files.some((f) => f.status === "pending");

  return (
    <div className="space-y-4">
      {/* Source Type Selector */}
      <div className="flex items-center gap-3">
        <label className="text-sm text-muted-foreground">Source Type:</label>
        <select
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-card border border-border text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="transcript">User Interview Transcript</option>
          <option value="review">App / Product Review</option>
          <option value="support_ticket">Support Ticket</option>
          <option value="analytics">Analytics Export</option>
        </select>
      </div>

      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all",
          isDragActive
            ? "border-blue-500 bg-blue-500/10"
            : "border-border/50 hover:border-blue-500/50 hover:bg-accent/20"
        )}
      >
        <input {...getInputProps()} />
        <Upload className={cn("w-10 h-10 mx-auto mb-4", isDragActive ? "text-blue-400" : "text-muted-foreground")} />
        <p className="font-semibold">
          {isDragActive ? "Drop files here..." : "Drag & drop files here"}
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          or click to select · PDF, TXT, CSV, JSON · Max 10MB
        </p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map(({ file, status, message }) => (
            <div key={file.name} className="flex items-center gap-3 glass-card p-3">
              <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{file.name}</div>
                <div className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB
                  {message && <span className={cn("ml-2", status === "error" ? "text-red-400" : "text-green-400")}>· {message}</span>}
                </div>
              </div>
              <div className="shrink-0">
                {status === "pending" && (
                  <button onClick={() => removeFile(file)} className="p-1 hover:text-red-400 transition">
                    <X className="w-4 h-4" />
                  </button>
                )}
                {status === "uploading" && <Loader2 className="w-4 h-4 animate-spin text-blue-400" />}
                {status === "success" && <CheckCircle className="w-4 h-4 text-green-400" />}
                {status === "error" && <XCircle className="w-4 h-4 text-red-400" />}
              </div>
            </div>
          ))}

          {hasPending && (
            <button
              onClick={uploadAll}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
            >
              Upload {files.filter((f) => f.status === "pending").length} file(s)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
