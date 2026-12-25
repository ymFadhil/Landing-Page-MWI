import { CinematicFoodStory } from "@/components/CinematicFoodStory";
import { CustomerReviews } from "@/components/CustomerReviews";
import { FoodGallery } from "@/components/FoodGallery";
import { HeritageStory } from "@/components/HeritageStory";
import { HeroExperience } from "@/components/HeroExperience";
import { InteractiveFoodMenu } from "@/components/InteractiveFoodMenu";
import { Motion } from "@/components/Motion";
import { MurtabakAnatomy } from "@/components/MurtabakAnatomy";
import { MurtabakChallenge } from "@/components/MurtabakChallenge";
import { RestaurantLocation, SiteFooter } from "@/components/RestaurantLocation";
import { SiteNavigation } from "@/components/SiteNavigation";

export default function Home() {
  return (
    <>
      <SiteNavigation />
      <main>
        <HeroExperience />
        <CinematicFoodStory />
        <MurtabakChallenge />
        <InteractiveFoodMenu />
        <MurtabakAnatomy />
        <HeritageStory />
        <FoodGallery />
        <CustomerReviews />
        <RestaurantLocation />
      </main>
      <SiteFooter />
      <div id="curtain" aria-hidden="true"><i /><i /></div>
      <Motion />
    </>
  );
}
