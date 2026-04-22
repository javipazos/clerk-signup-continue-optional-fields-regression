import { SignUp } from '@clerk/clerk-react';

export default function App() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
      <SignUp
        appearance={{
          layout: { showOptionalFields: true },
        }}
      />
    </div>
  );
}
