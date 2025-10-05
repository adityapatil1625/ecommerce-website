const AuthLoader = () => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 z-50">
      <div className="flex flex-col items-center gap-6">
        {/* Animated Logo/Icon */}
        <div className="relative w-20 h-20">
          {/* Outer spinning ring */}
          <div
            className="absolute inset-0 rounded-full border-4 border-transparent animate-spin"
            style={{
              borderTopColor: '#1E3A8A',
              borderRightColor: '#3B82F6',
              animationDuration: '1.5s'
            }}
          />

          {/* Middle pulsing ring */}
          <div
            className="absolute inset-2 rounded-full border-4 border-transparent animate-ping"
            style={{
              borderTopColor: '#60A5FA',
              animationDuration: '2s'
            }}
          />

          {/* Center icon */}
          <div
            className="absolute inset-0 flex items-center justify-center text-3xl font-bold"
            style={{ color: '#1E3A8A' }}
          >
            H
          </div>
        </div>

        {/* Loading text with dots animation */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-medium" style={{ color: '#1E3A8A' }}>
            Loading
          </span>
          <div className="flex gap-1">
            <span
              className="w-2 h-2 rounded-full animate-bounce"
              style={{
                backgroundColor: '#1E3A8A',
                animationDelay: '0ms',
                animationDuration: '1s'
              }}
            />
            <span
              className="w-2 h-2 rounded-full animate-bounce"
              style={{
                backgroundColor: '#3B82F6',
                animationDelay: '150ms',
                animationDuration: '1s'
              }}
            />
            <span
              className="w-2 h-2 rounded-full animate-bounce"
              style={{
                backgroundColor: '#60A5FA',
                animationDelay: '300ms',
                animationDuration: '1s'
              }}
            />
          </div>
        </div>

        {/* Subtitle */}
        <p className="text-sm text-gray-600 animate-pulse">
          Checking authentication...
        </p>
      </div>

      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute w-64 h-64 rounded-full opacity-20 animate-pulse"
          style={{
            backgroundColor: '#1E3A8A',
            top: '10%',
            right: '15%',
            animationDuration: '3s'
          }}
        />
        <div
          className="absolute w-96 h-96 rounded-full opacity-10 animate-pulse"
          style={{
            backgroundColor: '#3B82F6',
            bottom: '5%',
            left: '10%',
            animationDuration: '4s'
          }}
        />
      </div>
    </div>
  );
};

export default AuthLoader;
