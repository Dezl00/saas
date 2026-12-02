import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';

import 'api_client.dart';

class ImageUploadService {
  ImageUploadService(this.api);
  final ApiClient api;
  final ImagePicker _picker = ImagePicker();

  Future<XFile?> pickImage({ImageSource source = ImageSource.gallery}) =>
      _picker.pickImage(source: source, imageQuality: 90, maxWidth: 3072, maxHeight: 3072);

  Future<String?> pickAndUpload({ImageSource source = ImageSource.gallery}) async {
    final image = await pickImage(source: source);
    if (image == null) return null;
    final bytes = await image.readAsBytes();
    final form = FormData.fromMap({
      'file': MultipartFile.fromBytes(bytes, filename: image.name),
    });
    final response = await api.dio.post(
      '/store/upload',
      data: form,
      options: Options(contentType: 'multipart/form-data'),
    );
    return response.data['data']['url']?.toString();
  }
}
