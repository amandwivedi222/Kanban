import React from 'react';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { ProjectList } from './components/ProjectList';

function App() {
  return (
    <AuthProvider>
      <ProtectedRoute>
        <Layout title="Project Management Dashboard">
          <ProjectList />
        </Layout>
      </ProtectedRoute>
    </AuthProvider>
  );
}

export default App;