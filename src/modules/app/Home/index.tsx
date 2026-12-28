import { Banner } from "@/components/layout/Banner";
import { storefront } from "../storefront";
import { StoreServices } from "./StoreServices";
import { HomeSections } from "./HomeSections";

export default function Home() {
  return (
    <div className={`${storefront} -mt-5 tablet:-mt-8`}>
      <Banner />
      <HomeSections />
      <StoreServices />
    </div>
  );
}
