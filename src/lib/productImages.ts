export const MAX_IMAGES_PER_COLOR = 6;
export const imageLimitMessage = `Mỗi màu chỉ được có tối đa ${MAX_IMAGES_PER_COLOR} ảnh.`;

export function countImagesByColor(
  images: readonly { colorId: string | null }[],
) {
  const counts = new Map<string, number>();
  for (const image of images) {
    const key = image.colorId ?? "";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
