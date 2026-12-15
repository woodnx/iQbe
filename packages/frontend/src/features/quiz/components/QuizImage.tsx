import { Center, Image, ImageProps, Skeleton, Text } from "@mantine/core";
import { IconPhotoOff } from "@tabler/icons-react";
import { useQuizImage } from "../useQuizImage";

interface Props extends ImageProps {
  qid: string;
  imageId: string;
  alt: string;
}

/** クイズの画像。認証付きで取得するため、読み込み中と失敗時の表示も持つ。 */
export function QuizImage({ qid, imageId, alt, w, h, ...others }: Props) {
  const { url, isError } = useQuizImage(qid, imageId);

  if (isError)
    return (
      <Center w={w} h={h} bg="gray.1" style={{ borderRadius: 8 }}>
        <Text size="xs" c="dimmed" ta="center">
          <IconPhotoOff size={18} />
          <br />
          読み込めませんでした
        </Text>
      </Center>
    );
  if (!url) return <Skeleton w={w} h={h} radius="md" />;
  return <Image src={url} alt={alt} w={w} h={h} radius="md" {...others} />;
}
