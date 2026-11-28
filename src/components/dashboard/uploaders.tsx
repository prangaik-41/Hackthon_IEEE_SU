"use client";

import { useState } from "react";
import { FileUploader } from "./file-uploader";
import { Field, Select } from "@/components/ui/form";
import {
  createProjectUploadAction, createVerificationUploadAction, finalizeProjectUploadAction, finalizeVerificationUploadAction,
} from "@/app/dashboard/actions";

export function VerificationUploader({ maxMb, disabled }: { maxMb: number; disabled?: boolean }) {
  const [docType, setDocType] = useState("student_id");
  return (
    <div className="space-y-4">
      <Field label="Document type" htmlFor="doc-type" required>
        <Select id="doc-type" value={docType} onChange={(e) => setDocType(e.target.value)} disabled={disabled}>
          <option value="student_id">Student ID card</option>
          <option value="bonafide">Bonafide certificate</option>
          <option value="fee_receipt">Current fee receipt</option>
          <option value="other_institutional_proof">Other approved institutional proof</option>
        </Select>
      </Field>
      <FileUploader
        label="Upload institutional proof"
        help={`PDF, JPG or PNG · max ${maxMb} MB · must clearly show your name and institution`}
        accept="application/pdf,image/jpeg,image/png"
        maxMb={maxMb}
        disabled={disabled}
        prepare={(meta) => createVerificationUploadAction(meta)}
        finalize={(meta) => finalizeVerificationUploadAction({ ...meta, documentType: docType })}
      />
    </div>
  );
}

export function ProjectFileUploader({ teamId, projectId, kind, label, accept, maxMb, disabled }: { teamId: string; projectId: string; kind: string; label: string; accept: string; maxMb: number; disabled?: boolean }) {
  return (
    <FileUploader
      compact
      label={label}
      accept={accept}
      maxMb={maxMb}
      disabled={disabled}
      prepare={(meta) => createProjectUploadAction({ ...meta, teamId, kind })}
      finalize={(meta) => finalizeProjectUploadAction({ ...meta, projectId, kind })}
    />
  );
}
