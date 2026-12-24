export function cropSize(
    width: number, height: number, aspect: number,
) {
    const cropWidth = Math.min(width, height * aspect);
    return { width: cropWidth, height: cropWidth / aspect };
}
