"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FileUp } from "lucide-react";
import { toast } from "sonner";
import { thHref } from "@/taxhacker/lib/base";
import { useTaxHacker } from "@/taxhacker/state/store";

const DOCUMENTS_HREF = thHref("/documents");

/** Uploads every file, one toast per file. Shared by the page-wide drop and the file picker. */
export function useUploadFiles() {
  const { addUpload } = useTaxHacker();
  const pathname = usePathname();
  const router = useRouter();

  return useCallback(
    async (files: FileList | File[]) => {
      const onDocuments = pathname === DOCUMENTS_HREF;
      for (const file of Array.from(files)) {
        const id = toast.loading(`Reading ${file.name}…`);
        try {
          const doc = await addUpload(file);
          toast.success(`${doc.name} added to the file`, {
            id,
            description: doc.notes,
            action: onDocuments ? undefined : { label: "View", onClick: () => router.push(DOCUMENTS_HREF) },
          });
        } catch (err) {
          toast.error(`${file.name} was not added`, {
            id,
            description: err instanceof Error ? err.message : "Upload failed",
          });
        }
      }
    },
    [addUpload, pathname, router],
  );
}

const carriesFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

/**
 * Lets a file be dropped anywhere in the app. Without this, a file released outside the
 * drop zone makes the browser open it and leave the app.
 */
export function FileDropOverlay() {
  const upload = useUploadFiles();
  const [active, setActive] = useState(false);

  useEffect(() => {
    // dragenter/dragleave fire for every child crossed: count them so the overlay does not flicker.
    let depth = 0;
    const enter = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      depth += 1;
      setActive(true);
    };
    const over = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const leave = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setActive(false);
    };
    const drop = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setActive(false);
      if (e.dataTransfer?.files.length) void upload(e.dataTransfer.files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [upload]);

  if (!active) return null;
  return (
    <div className="th-drop-overlay" aria-hidden>
      <div className="th-drop-overlay-card">
        <FileUp aria-hidden />
        <strong>Drop to add to the company file</strong>
        <span>CSV, PDF, JSON, XML, Markdown or text. Several files at once.</span>
      </div>
    </div>
  );
}
