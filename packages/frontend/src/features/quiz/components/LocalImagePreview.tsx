import { Image, ImageProps, Skeleton } from "@mantine/core";
import { useEffect, useState } from "react";
import { bindObjectUrl } from "../quizImages";

interface Props extends ImageProps {
  file: File;
  alt: string;
}

/** まだ送っていない画像ファイルのプレビュー。 */
export function LocalImagePreview({ file, alt, w, h, ...others }: Props) {
  const [url, setUrl] = useState<string>();
  // useQuizImage と同じく、URL の作成と解放を effect にまとめる
  useEffect(() => bindObjectUrl(file, setUrl), [file]);

  if (!url) return <Skeleton w={w} h={h} radius="md" />;
  return <Image src={url} alt={alt} w={w} h={h} radius="md" {...others} />;
}
