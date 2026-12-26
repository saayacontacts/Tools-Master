import { BatchFormatConverter } from './BatchFormatConverter';

export default function PngToJpgTool() {
  return (
    <BatchFormatConverter
      accept="image/png,.png"
      acceptedExtensions={['png']}
      targetMime="image/jpeg"
      targetExt="jpg"
      showBackgroundFill
      showQuality
      dropzoneLabel="Drop PNG images to convert to JPG"
      dropzoneHint="Convert transparent or opaque PNG graphics to compact JPG files with customizable background fill."
      zipSuffix="png-to-jpg"
    />
  );
}
