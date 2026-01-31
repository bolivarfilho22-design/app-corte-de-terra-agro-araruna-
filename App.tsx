import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { RequestForm } from './pages/RequestForm';
import { RequestList } from './pages/RequestList';
import { FarmerList } from './pages/FarmerList';
import { ServiceRequest, Farmer } from './types';
import { Menu, Loader2 } from 'lucide-react';
import { supabase } from './utils/supabaseClient';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [editingRequest, setEditingRequest] = useState<ServiceRequest | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Funções de API do Supabase ---

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Buscar Agricultores
      const { data: farmersData, error: farmersError } = await supabase
        .from('farmers')
        .select('*')
        .order('name');
      
      if (farmersError) throw farmersError;

      // Mapear campos do banco (snake_case) para o frontend (camelCase)
      const mappedFarmers: Farmer[] = (farmersData || []).map((f: any) => ({
        id: f.id,
        name: f.name,
        cpf: f.cpf,
        phone: f.phone,
        address: f.address,
        reference: f.reference,
        registrationDate: f.registration_date
      }));
      setFarmers(mappedFarmers);

      // 2. Buscar Solicitações (com join em farmers para pegar nomes)
      const { data: requestsData, error: requestsError } = await supabase
        .from('service_requests')
        .select('*, farmers(name, cpf)')
        .order('request_date', { ascending: false });

      if (requestsError) throw requestsError;

      const mappedRequests: ServiceRequest[] = (requestsData || []).map((r: any) => ({
        id: r.id,
        farmerId: r.farmer_id,
        farmerName: r.farmers?.name || 'Desconhecido',
        cpf: r.farmers?.cpf || '---',
        address: r.address,
        reference: r.reference,
        serviceType: r.service_type,
        status: r.status,
        requestDate: r.request_date,
        sentDate: r.sent_date,
        completionDate: r.completion_date,
        observations: r.observations
      }));
      setRequests(mappedRequests);

    } catch (error) {
      console.error("Erro ao buscar dados:", error);
      alert("Erro de conexão com o banco de dados.");
    } finally {
      setLoading(false);
    }
  };

  // Carregar dados ao iniciar
  useEffect(() => {
    fetchData();
  }, []);

  // --- Handlers de Ações ---

  const handleSaveFarmer = async (farmer: Farmer) => {
    setLoading(true);
    try {
      const dbFarmer = {
        id: farmer.id, // Usa o ID gerado pelo frontend ou existente
        name: farmer.name,
        cpf: farmer.cpf,
        phone: farmer.phone,
        address: farmer.address,
        reference: farmer.reference,
        registration_date: farmer.registrationDate
      };

      // Upsert: Insere ou Atualiza baseado no ID
      const { error } = await supabase
        .from('farmers')
        .upsert(dbFarmer);

      if (error) throw error;
      
      await fetchData(); // Atualiza a lista
    } catch (error) {
      console.error("Erro ao salvar agricultor:", error);
      alert("Falha ao salvar agricultor.");
      setLoading(false);
    }
  };

  const handleDeleteFarmer = async (id: string) => {
    if (!confirm('Tem certeza? Isso apagará também o histórico de serviços deste agricultor.')) return;
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('farmers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error("Erro ao excluir:", error);
      alert("Falha ao excluir agricultor.");
      setLoading(false);
    }
  };

  const handleSaveRequest = async (request: ServiceRequest) => {
    setLoading(true);
    try {
      const dbRequest = {
        id: request.id,
        farmer_id: request.farmerId,
        service_type: request.serviceType,
        status: request.status,
        request_date: request.requestDate,
        sent_date: request.sentDate || null,
        completion_date: request.completionDate || null,
        observations: request.observations,
        address: request.address,
        reference: request.reference
      };

      // Upsert: Insere ou Atualiza
      const { error } = await supabase
        .from('service_requests')
        .upsert(dbRequest);

      if (error) throw error;

      setEditingRequest(null);
      await fetchData();
      setActiveTab('services');
    } catch (error) {
      console.error("Erro ao salvar serviço:", error);
      alert("Falha ao salvar serviço.");
      setLoading(false);
    }
  };

  const handleEditRequest = (request: ServiceRequest) => {
    setEditingRequest(request);
    setActiveTab('new_service');
  };

  const handleDeleteRequest = async (id: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('service_requests')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error("Erro ao excluir serviço:", error);
      alert("Falha ao excluir serviço.");
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: ServiceRequest['status'], date?: string) => {
     setLoading(true);
     try {
       const updates: any = { status: newStatus };
       if (newStatus === 'Concluido' && date) {
         updates.completion_date = date;
       }
       
       const { error } = await supabase
         .from('service_requests')
         .update(updates)
         .eq('id', id);

       if (error) throw error;
       await fetchData();
     } catch (error) {
       console.error("Erro ao atualizar status:", error);
       alert("Falha ao atualizar status.");
       setLoading(false);
     }
  };

  if (loading && farmers.length === 0 && requests.length === 0) {
      return (
          <div className="flex items-center justify-center h-screen bg-gray-50">
              <div className="text-center">
                  <Loader2 size={48} className="animate-spin text-emerald-600 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium">Carregando Sistema...</p>
              </div>
          </div>
      );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
            setActiveTab(tab);
            if (tab === 'new_service') setEditingRequest(null);
        }} 
        isOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile Header */}
        <header className="bg-emerald-900 shadow-md lg:hidden h-16 flex items-center px-4 justify-between z-10">
          <button onClick={() => setIsSidebarOpen(true)} className="text-white hover:bg-emerald-800 p-2 rounded-lg transition">
            <Menu size={24} />
          </button>
          <span className="font-bold text-lg text-white tracking-wide">AgroGestão</span>
          <div className="w-10"></div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-auto p-4 md:p-8 relative">
          {/* Loading Indicator for background updates */}
          {loading && (farmers.length > 0 || requests.length > 0) && (
             <div className="absolute top-4 right-4 z-50 bg-white/90 backdrop-blur px-4 py-2 rounded-full shadow-lg border border-emerald-100 flex items-center text-sm font-medium text-emerald-800 animate-pulse">
                 <Loader2 size={16} className="animate-spin mr-2 text-emerald-600" /> Atualizando...
             </div>
          )}

          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard requests={requests} />}
            
            {activeTab === 'farmers' && (
                <FarmerList 
                    farmers={farmers}
                    requests={requests}
                    onSaveFarmer={handleSaveFarmer}
                    onDeleteFarmer={handleDeleteFarmer}
                    onSaveService={handleSaveRequest}
                />
            )}

            {activeTab === 'new_service' && (
              <RequestForm 
                onSave={handleSaveRequest} 
                onCancel={() => {
                    setEditingRequest(null);
                    setActiveTab('services');
                }}
                existingRequest={editingRequest}
                farmers={farmers}
                onRequestNewFarmer={() => setActiveTab('farmers')}
              />
            )}
            
            {(activeTab === 'services' || activeTab === 'reports') && (
              <RequestList 
                requests={requests} 
                onEdit={handleEditRequest} 
                onDelete={handleDeleteRequest}
                onStatusChange={handleStatusChange}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;