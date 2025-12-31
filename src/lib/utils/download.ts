/**
 * Download file with custom filename
 * Fetches the file as a blob and downloads with the product name from Supabase
 */
export async function downloadFileWithName(
  downloadUrl: string,
  productName: string
): Promise<boolean> {
  try {
    // Fetch the actual file
    const fileResponse = await fetch(downloadUrl);
    if (!fileResponse.ok) {
      console.warn("Failed to fetch file for blob download");
      return false;
    }

    const blob = await fileResponse.blob();

    // Get the file extension from the original URL or Content-Type
    const contentType = fileResponse.headers.get("content-type") || "";
    let extension = "";

    // Try to extract extension from URL
    try {
      const urlPath = new URL(downloadUrl).pathname;
      const urlExt = urlPath.split(".").pop();
      if (urlExt && urlExt.length <= 5 && urlExt !== urlPath) {
        extension = `.${urlExt}`;
      }
    } catch {
      // URL parsing failed, use content type
    }

    // Fallback to content type based extension
    if (!extension) {
      if (contentType.includes("zip")) {
        extension = ".zip";
      } else if (contentType.includes("pdf")) {
        extension = ".pdf";
      } else if (contentType.includes("rar")) {
        extension = ".rar";
      } else if (contentType.includes("epub")) {
        extension = ".epub";
      } else if (contentType.includes("docx")) {
        extension = ".docx";
      } else if (contentType.includes("xlsx")) {
        extension = ".xlsx";
      } else if (contentType.includes("pptx")) {
        extension = ".pptx";
      } else if (contentType.includes("m4a")) {
        extension = ".m4a";
      } else if (contentType.includes("mp3")) {
        extension = ".mp3";
      } else if (contentType.includes("mp4")) {
        extension = ".mp4";
      } else if (contentType.includes("mkv")) {
        extension = ".mkv";
      } else if (contentType.includes("mov")) {
        extension = ".mov";
      } else if (contentType.includes("wav")) {
        extension = ".wav";
      } else if (
        contentType.includes("figma") ||
        contentType.includes("application/octet-stream")
      ) {
        extension = ".fig";
      }
    }

    // Create sanitized filename
    const sanitizedName = productName
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .toLowerCase();
    const finalFileName = `${sanitizedName}${extension}`;

    // Create download link
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = finalFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.warn("Blob download failed:", error);
    return false;
  }
}

/**
 * Open URL in new tab (fallback download method)
 */
export function downloadViaWindow(downloadUrl: string): void {
  window.open(downloadUrl, "_blank");
}
