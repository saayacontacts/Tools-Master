import { BatchFormatConverter } from './BatchFormatConverter';

export default function WebpToJpgTool() {
  return (
    <BatchFormatConverter
      accept="image/webp,.webp"
      acceptedExtensions={['webp']}
      targetMime="image/jpeg"
      targetExt="jpg"
      showBackgroundFill
      showQuality
      dropzoneLabel="Drop WebP images to convert to JPG"
      dropzoneHint="Convert modern WebP images to universally compatible JPG files directly in your browser."
      zipSuffix="webp-to-jpg"
    />
  );
}
