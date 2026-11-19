import Landing from "./pages/landing";

function App() {
  return (
    <div className="relative min-h-screen">
      {/* Ambient Background & Blurred Orbs */}
      {/* <div className="page-bg fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[8%] left-[5%] h-[300px] w-[300px] rounded-full bg-blue-600 opacity-45 blur-[60px]" />
        <div className="absolute top-[20%] right-[8%] h-[260px] w-[260px] rounded-full bg-purple-600 opacity-45 blur-[60px]" />
        <div className="absolute bottom-[8%] left-[35%] h-[220px] w-[220px] rounded-full bg-teal-500 opacity-45 blur-[60px]" />
      </div> */}

      <Landing />
    </div>
  );
}

export default App;
