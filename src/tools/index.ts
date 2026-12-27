import { lazy, type ComponentType } from 'react';

/**
 * Modular registry for live browser-side tool implementations.
 * Each tool is lazily loaded so initial page bundles stay lightweight.
 */
export const LIVE_TOOL_COMPONENTS: Record<string, ComponentType> = {
  // Phase 2 — PDF Tools (10 live)
  'merge-pdf': lazy(() => import('./pdf/MergePdfTool')),
  'split-pdf': lazy(() => import('./pdf/SplitPdfTool')),
  'compress-pdf': lazy(() => import('./pdf/CompressPdfTool')),
  'pdf-to-jpg': lazy(() => import('./pdf/PdfToJpgTool')),
  'jpg-to-pdf': lazy(() => import('./pdf/JpgToPdfTool')),
  'rotate-pdf': lazy(() => import('./pdf/RotatePdfTool')),
  'extract-pdf-pages': lazy(() => import('./pdf/ExtractPdfPagesTool')),
  'add-page-numbers-to-pdf': lazy(() => import('./pdf/AddPageNumbersTool')),
  'remove-pdf-pages': lazy(() => import('./pdf/RemovePdfPagesTool')),
  'pdf-metadata-viewer': lazy(() => import('./pdf/PdfMetadataViewerTool')),
  'scan-edit-print': lazy(() => import('./pdf/ScanEditPrintTool')),

  // Phase 3 — Image Tools (10 live)
  'image-compressor': lazy(() => import('./image/ImageCompressorTool')),
  'image-resizer': lazy(() => import('./image/ImageResizerTool')),
  'image-cropper': lazy(() => import('./image/ImageCropperTool')),
  'jpg-to-png-converter': lazy(() => import('./image/JpgToPngTool')),
  'png-to-jpg-converter': lazy(() => import('./image/PngToJpgTool')),
  'webp-to-jpg-converter': lazy(() => import('./image/WebpToJpgTool')),
  'image-to-base64': lazy(() => import('./image/ImageToBase64Tool')),
  'base64-to-image': lazy(() => import('./image/Base64ToImageTool')),
  'passport-photo-maker': lazy(() => import('./image/PassportPhotoMakerTool')),
  'image-dimension-checker': lazy(() => import('./image/ImageDimensionCheckerTool')),

  // Phase 4 — Calculator Tools (10 live)
  'age-calculator': lazy(() => import('./calculator/AgeCalculatorTool')),
  'percentage-calculator': lazy(() => import('./calculator/PercentageCalculatorTool')),
  'gst-calculator': lazy(() => import('./calculator/GstCalculatorTool')),
  'emi-calculator': lazy(() => import('./calculator/EmiCalculatorTool')),
  'simple-interest-calculator': lazy(() => import('./calculator/SimpleInterestCalculatorTool')),
  'compound-interest-calculator': lazy(() => import('./calculator/CompoundInterestCalculatorTool')),
  'date-difference-calculator': lazy(() => import('./calculator/DateDifferenceCalculatorTool')),
  'bmi-calculator': lazy(() => import('./calculator/BmiCalculatorTool')),
  'salary-calculator': lazy(() => import('./calculator/SalaryCalculatorTool')),
  'discount-calculator': lazy(() => import('./calculator/DiscountCalculatorTool')),

  // Phase 5 — Text Tools (10 live)
  'word-counter': lazy(() => import('./text/WordCounterTool')),
  'character-counter': lazy(() => import('./text/CharacterCounterTool')),
  'case-converter': lazy(() => import('./text/CaseConverterTool')),
  'remove-duplicate-lines': lazy(() => import('./text/RemoveDuplicateLinesTool')),
  'remove-extra-spaces': lazy(() => import('./text/RemoveExtraSpacesTool')),
  'text-reverser': lazy(() => import('./text/TextReverserTool')),
  'find-and-replace-text': lazy(() => import('./text/FindAndReplaceTool')),
  'text-to-slug-converter': lazy(() => import('./text/TextToSlugTool')),
  'text-diff-checker': lazy(() => import('./text/TextDiffCheckerTool')),
  'lorem-ipsum-generator': lazy(() => import('./text/LoremIpsumGeneratorTool')),

  // Phase 5 — Developer Tools (10 live)
  'json-formatter': lazy(() => import('./dev/JsonFormatterTool')),
  'json-validator': lazy(() => import('./dev/JsonValidatorTool')),
  'html-formatter': lazy(() => import('./dev/HtmlFormatterTool')),
  'css-minifier': lazy(() => import('./dev/CssMinifierTool')),
  'javascript-minifier': lazy(() => import('./dev/JsMinifierTool')),
  'base64-encoder': lazy(() => import('./dev/Base64EncoderTool')),
  'base64-decoder': lazy(() => import('./dev/Base64DecoderTool')),
  'url-encoder': lazy(() => import('./dev/UrlEncoderTool')),
  'url-decoder': lazy(() => import('./dev/UrlDecoderTool')),
  'uuid-generator': lazy(() => import('./dev/UuidGeneratorTool')),
};

export function hasLiveImplementation(slug: string): boolean {
  return Boolean(LIVE_TOOL_COMPONENTS[slug]);
}
