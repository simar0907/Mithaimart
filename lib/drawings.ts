// The drawings in public/products and public/boxes, for the admin forms.
const list = (folder: string, slugs: string) =>
  slugs.split(" ").map((slug) => ({ name: (slug[0].toUpperCase() + slug.slice(1)).replaceAll("-", " "), path: `/${folder}/${slug}.svg` }));

export const PRODUCT_DRAWINGS = list(
  "products",
  "agra-petha aloo-bhujia banana-chips besan-laddoo bhakarwadi chakli chhena-poda coconut-barfi dharwad-peda ghevar gulab-jamun jalebi jhal-muri-mix kaju-katli kesar-peda khaja mathri methi-khakhra mohanthal moong-dal motichoor-laddoo murukku mysore-pak nimki poha-chivda puran-poli ribbon-pakoda rose-sandesh rosogolla soan-papdi",
);
export const BOX_DRAWINGS = list("boxes", "diwali ganesh-chaturthi holi raksha-bandhan");
