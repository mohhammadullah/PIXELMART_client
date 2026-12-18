"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  API_URL,
  type CategoryDto,
  type SellerProductDto,
  type UploadedFileDto,
  fetchCategories,
  formatBytes,
  uploadSellerFile,
} from "@/lib/products";
import { apiFetch, tokenStore } from "@/lib/session";

type SellerProductFormProps = {
  mode: "create" | "edit";
  initialProduct?: SellerProductDto;
};

export function SellerProductForm({ mode, initialProduct }: SellerProductFormProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryDto[]>([]);

  const [title, setTitle] = useState(initialProduct?.title ?? "");
  const [summary, setSummary] = useState(initialProduct?.summary ?? "");
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [whatsIncludedText, setWhatsIncludedText] = useState(
    initialProduct?.whatsIncluded.join("\n") ?? "",
  );
  const [categoryId, setCategoryId] = useState(initialProduct?.category?.id ?? "");
  const [tagsText, setTagsText] = useState(initialProduct?.tags.join(", ") ?? "");
  const [priceUsd, setPriceUsd] = useState(
    initialProduct ? (initialProduct.priceCents / 100).toFixed(2) : "19.00",
  );

  const [assetFile, setAssetFile] = useState<UploadedFileDto | null>(
    initialProduct?.file
      ? {
          id: initialProduct.file.id,
          purpose: "asset",
          originalName: initialProduct.file.originalName,
          mimeType: initialProduct.file.mimeType,
          sizeBytes: initialProduct.file.sizeBytes,
          checksumSha256: "",
          createdAt: "",
        }
      : null,
  );
  const [previewFileId, setPreviewFileId] = useState<string | null>(
    initialProduct?.previewFileId ?? null,
  );
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [uploadingPreview, setUploadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const list = await fetchCategories();
      setCategories(list);
      if (!categoryId && list[0]) {
        setCategoryId(list[0].id);
      }
    })();
  }, [categoryId]);

  useEffect(() => {
    if (!initialProduct?.sellerPreviewUrl || previewBlobUrl) return;
    let active = true;
    const token = tokenStore.get();
    if (!token) return;
    void fetch(`${API_URL}${initialProduct.sellerPreviewUrl}`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: "include",
    }).then(async (res) => {
      if (!res.ok || !active) return;
      const blob = await res.blob();
      if (active) setPreviewBlobUrl(URL.createObjectURL(blob));
    });
    return () => {
      active = false;
    };
  }, [initialProduct?.sellerPreviewUrl, previewBlobUrl]);

  async function handleAssetChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    setError(null);
    setStatusMessage(null);

    const result = await uploadSellerFile(file, "asset");
    setUploadingAsset(false);
    if (result.error || !result.file) {
      setError(result.error ?? "Could not upload digital product file.");
      return;
    }
    setAssetFile(result.file);
    setStatusMessage(`Uploaded deliverable "${result.file.originalName}".`);
  }

  async function handlePreviewChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingPreview(true);
    setError(null);
    setStatusMessage(null);

    const result = await uploadSellerFile(file, "preview");
    setUploadingPreview(false);
    if (result.error || !result.file) {
      setError(result.error ?? "Could not upload preview image.");
      return;
    }
    setPreviewFileId(result.file.id);
    setPreviewBlobUrl(URL.createObjectURL(file));
    setStatusMessage(`Uploaded preview image "${result.file.originalName}".`);
  }

  async function submitProduct(submitForReview: boolean) {
    setError(null);
    setStatusMessage(null);

    if (!assetFile?.id) {
      setError("Upload the digital product deliverable file before saving.");
      return;
    }
    if (!categoryId) {
      setError("Choose a category for this product.");
      return;
    }

    const parsedUsd = Number(priceUsd);
    if (!Number.isFinite(parsedUsd) || parsedUsd < 0) {
      setError("Enter a valid non-negative price in USD.");
      return;
    }
    const priceCents = Math.round(parsedUsd * 100);

    const whatsIncluded = whatsIncludedText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (whatsIncluded.length === 0) {
      setError("List at least one included item (one per line).");
      return;
    }

    const tags = tagsText
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length >= 2)
      .slice(0, 8);

    setSaving(true);
    const payload = {
      title: title.trim(),
      summary: summary.trim(),
      description: description.trim(),
      whatsIncluded,
      categoryId,
      tags,
      priceCents,
      fileId: assetFile.id,
      previewFileId,
      submitForReview,
    };

    const url =
      mode === "create"
        ? "/api/seller/products"
        : `/api/seller/products/${initialProduct!.id}`;
    const method = mode === "create" ? "POST" : "PATCH";

    const response = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { error?: string };
    setSaving(false);

    if (!response.ok) {
      setError(data.error ?? "Could not save product.");
      return;
    }

    router.push("/seller");
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{mode === "create" ? "Product details" : "Edit product"}</CardTitle>
        <CardDescription>
          {mode === "edit" && initialProduct?.status === "approved"
            ? "Saving edits returns an approved product to pending review before it goes public again."
            : "Deliverable files are stored privately and never exposed on public product pages."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submitProduct(true);
          }}
          className="flex flex-col gap-6"
        >
          {error ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
            >
              {error}
            </p>
          ) : null}
          {statusMessage ? (
            <p
              role="status"
              className="rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground"
            >
              {statusMessage}
            </p>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-[1fr_11rem]">
            <div className="flex flex-col gap-2">
              <label htmlFor="title" className="text-sm font-medium">
                Product title
              </label>
              <Input
                id="title"
                name="title"
                minLength={3}
                maxLength={120}
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Editorial Grid UI Kit"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="priceUsd" className="text-sm font-medium">
                Price (USD)
              </label>
              <Input
                id="priceUsd"
                name="priceUsd"
                type="number"
                step="0.01"
                min="0"
                max="100000"
                required
                value={priceUsd}
                onChange={(event) => setPriceUsd(event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="categoryId" className="text-sm font-medium">
                Category
              </label>
              <select
                id="categoryId"
                name="categoryId"
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-surface px-3 py-2 text-ink"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="tags" className="text-sm font-medium">
                Tags{" "}
                <span className="font-normal text-muted-foreground">(comma-separated)</span>
              </label>
              <Input
                id="tags"
                name="tags"
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
                placeholder="nextjs, tailwind, design-system"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="summary" className="text-sm font-medium">
              Short summary
            </label>
            <Input
              id="summary"
              name="summary"
              minLength={10}
              maxLength={240}
              required
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              placeholder="A focused two-line pitch shown on product cards."
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="description" className="text-sm font-medium">
              Full description
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              minLength={20}
              maxLength={5000}
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Explain what the product solves, technical requirements, and license scope."
              className="flex w-full rounded-md border border-input bg-surface px-3 py-2 text-ink placeholder:text-muted"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="whatsIncluded" className="text-sm font-medium">
              What&apos;s included{" "}
              <span className="font-normal text-muted-foreground">(one item per line)</span>
            </label>
            <textarea
              id="whatsIncluded"
              name="whatsIncluded"
              rows={3}
              required
              value={whatsIncludedText}
              onChange={(event) => setWhatsIncludedText(event.target.value)}
              placeholder={"Figma source file\nReact + Tailwind token kit\nChangelog and setup guide"}
              className="flex w-full rounded-md border border-input bg-surface px-3 py-2 text-ink placeholder:text-muted"
            />
          </div>

          <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="assetFile" className="text-sm font-medium">
                Digital deliverable file (private)
              </label>
              <input
                id="assetFile"
                name="assetFile"
                type="file"
                onChange={(event) => void handleAssetChange(event)}
                disabled={uploadingAsset || saving}
                className="block w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink file:mr-3 file:rounded file:border-0 file:bg-violet-soft file:px-3 file:py-1 file:text-xs file:font-medium file:text-ink"
              />
              <p className="text-xs text-muted-foreground">
                ZIP, PDF, JSON, Markdown, SVG, PNG, JPEG, WebP, or font files (max 25 MB).
              </p>
              {uploadingAsset ? (
                <p className="text-xs text-muted-foreground">Uploading deliverable…</p>
              ) : assetFile ? (
                <p className="text-xs font-medium text-ink">
                  Attached: {assetFile.originalName} ({formatBytes(assetFile.sizeBytes)})
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="previewFile" className="text-sm font-medium">
                Preview image{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input
                id="previewFile"
                name="previewFile"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => void handlePreviewChange(event)}
                disabled={uploadingPreview || saving}
                className="block w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink file:mr-3 file:rounded file:border-0 file:bg-muted-surface file:px-3 file:py-1 file:text-xs file:font-medium file:text-ink"
              />
              <p className="text-xs text-muted-foreground">
                PNG, JPEG, or WebP up to 5 MB. Leave blank for a clean typographic cover.
              </p>
              {uploadingPreview ? (
                <p className="text-xs text-muted-foreground">Uploading preview…</p>
              ) : previewBlobUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewBlobUrl}
                  alt="Uploaded product preview"
                  className="mt-1 h-24 w-32 rounded-md border border-line object-cover"
                />
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Button
              type="submit"
              disabled={saving || uploadingAsset || uploadingPreview}
            >
              {saving ? "Saving…" : "Submit for review"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving || uploadingAsset || uploadingPreview}
              onClick={() => void submitProduct(false)}
            >
              Save as draft
            </Button>
            <Button asChild variant="ghost">
              <Link href="/seller">Cancel</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
