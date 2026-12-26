import { BatchFormatConverter } from './BatchFormatConverter';

export default function JpgToPngTool() {
  return (
    <BatchFormatConverter
      accept="image/jpeg,image/jpg,.jpg,.jpeg"
      acceptedExtensions={['jpg', 'jpeg']}
      targetMime="image/png"
      targetExt="png"
      dropzoneLabel="Drop JPG / JPEG images to convert to PNG"
      dropzoneHint="Convert one or multiple JPEG photos into lossless PNG files locally using HTML5 Canvas."
      zipSuffix="jpg-to-png"
    />
  );
}
