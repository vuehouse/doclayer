from onnxruntime.quantization import quantize_dynamic, QuantType

quantize_dynamic(
    model_input="./onnx/model.onnx",
    model_output="./onnx/model_quantized.onnx",
    weight_type=QuantType.QInt8)