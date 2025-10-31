export const Projects = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center px-4 py-16">
      <div className="max-w-4xl mx-auto text-center">
        {/* Main Heading */}
        <h1 className="text-6xl md:text-8xl font-bold mb-8">
          <span className="text-gray-400">Launching</span>{" "}
          <span className="text-blue-600">Soon</span>
        </h1>

        {/* Subheading */}
        <p className="text-xl md:text-2xl text-gray-500 mb-12 max-w-2xl mx-auto leading-relaxed">
          We're working on something exciting. Stay tuned for updates on our upcoming projects!
        </p>

        {/* Decorative Element */}
        <div className="flex items-center justify-center gap-3 mb-16">
          <div className="h-1 w-20 bg-blue-600 rounded-full"></div>
          <div className="w-3 h-3 rounded-full bg-blue-600"></div>
          <div className="h-1 w-20 bg-blue-600 rounded-full"></div>
        </div>

        {/* Status Badge */}
        {/* <div className="inline-flex items-center gap-2 bg-white px-6 py-3 rounded-full shadow-lg border border-gray-200">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-600"></span>
          </span>
          <span className="text-gray-700 font-medium">Under Development</span>
        </div> */}

        {/* Simple Icon Illustration */}
        <div className="mt-16 flex justify-center gap-8 text-6xl opacity-20">
          <div  >🚀</div>
          <div  >💡</div>
          <div  >🎯</div>
        </div>
      </div>
    </div>
  );
};