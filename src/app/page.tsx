import { AwaySection } from "@/components/day/away-section";
import { ChatSection } from "@/components/day/chat-section";
import { CodeSection } from "@/components/day/code-section";
import { CostSection } from "@/components/day/cost-section";
import { DayBar } from "@/components/day/day-bar";
import { DayTracker } from "@/components/day/day-tracker";
import { Fresh } from "@/components/day/fresh";
import { Hero } from "@/components/day/hero";
import { HireSection } from "@/components/day/hire-section";
import { HomeSection } from "@/components/day/home-section";
import { Ledge } from "@/components/day/ledge";
import { LiveSection } from "@/components/day/live-section";
import { LunchSection } from "@/components/day/lunch-section";
import { NightSection } from "@/components/day/night-section";
import { RunSection } from "@/components/day/run-section";
import { KeepSection } from "@/components/day/keep-section";
import { TasksSection } from "@/components/day/tasks-section";
import { WindowLight } from "@/components/day/window-light";
import { Search } from "@/components/search/search";
import { TitleBar } from "@/components/window/title-bar";
import "@/components/day/day.css";

export default function HomePage() {
  return (
    <>
      <div data-chrome data-theme="light">
        <TitleBar current="home" trailing={<Search shape="tab" keys="always" />} />
        <div data-sky className="window-frame ambient" />
      </div>
      <main id="main" tabIndex={-1} className="outline-none">
        <div data-day data-theme="light" className="day">
          <Fresh>
          <WindowLight />
          <Hero />
          <HomeSection />
          <ChatSection />
          <HireSection />
          <LunchSection />
          <TasksSection />
          <CodeSection />
          <AwaySection />
          </Fresh>
        </div>
        <div data-night data-theme="dark" className="night">
          <WindowLight moon />
          <Fresh>
          <NightSection />
          <CostSection />
          <LiveSection />
          <KeepSection />
          <RunSection />
          </Fresh>
        </div>
      </main>
      <div data-chrome data-theme="light">
        <DayBar />
        <Ledge />
      </div>
      <DayTracker />
    </>
  );
}
