import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, MapPin, AlertTriangle, CheckCircle, UserPlus, X, Play, Clock, Timer, Phone, Mail, Car, User, Share2, Eye, Shield, Copy, ExternalLink, Map, Plus, Briefcase, FileText, Truck, Save, Edit, Trash2, Maximize2, Minimize2 } from 'lucide-react';
import SuseBrandMark from '../components/branding/SuseBrandMark';
import { useNavigate } from 'react-router-dom';
import TrackingMap from '../components/map/TrackingMap'; 
import { ProgressiveTimer, StaticDuration } from '../components/common/Timers';
import ValidationModal from '../components/modals/ValidationModal';
import ResolvedAlertModal from '../components/modals/ResolvedAlertModal';

const ROLE_LABELS = {
  master: 'Master',
  admin: 'Supervisor do Sistema',
  supervisor: 'Chefe de Atendimento',
  operator: 'Operador da Mesa',
  driver: 'Condutor'
};

const SECURITY_UNITS = [
    {
        label: "Batalhões de Policiamento de Área (BPM)",
        options: [
            "1º BPM – Asa Sul", "2º BPM – Taguatinga", "3º BPM – Ceilândia", "4º BPM – Guará",
            "5º BPM – Asa Norte", "6º BPM – Esplanada dos Ministérios", "7º BPM – Lago Sul", "8º BPM – Ceilândia",
            "9º BPM – Gama", "10º BPM – Ceilândia", "11º BPM – Samambaia", "12º BPM – Judiciário (Tribunais)",
            "13º BPM – Sobradinho", "14º BPM – Planaltina", "15º BPM – Ceilândia", "16º BPM – Brazlândia",
            "17º BPM – Águas Claras", "18º BPM – Recanto das Emas", "19º BPM – Ceilândia", "20º BPM – Paranoá",
            "21º BPM – São Sebastião", "22º BPM – Jardim Botânico", "23º BPM – Ceilândia", "24º BPM – Lago Norte",
            "25º BPM – Samambaia", "26º BPM – Santa Maria", "27º BPM – Recanto das Emas", "28º BPM – Riacho Fundo",
            "29º BPM – SIA/SCIA", "30º BPM – Planaltina", "31º BPM – Fercal (Ambiental)", "32º BPM – Ceilândia",
            "33º BPM – Sol Nascente/Pôr do Sol"
        ]
    },
    {
        label: "Batalhões Especializados e Operacionais",
        options: [
            "BOPE – Batalhão de Operações Especiais", "BPCHOQUE – Batalhão de Polícia de Choque",
            "BPATAMO – Batalhão de Polícia de Choque (Tático Motorizado)", "BPTRAN – Batalhão de Polícia de Trânsito",
            "BPRV – Batalhão de Polícia Rodoviária", "BPMA – Batalhão de Polícia Militar Ambiental",
            "BPCÃES – Batalhão de Policiamento com Cães", "BPGEP – Batalhão de Polícia de Guarda e Escolta",
            "BAvOp – Batalhão de Aviação Operacional", "BPESC – Batalhão de Polícia Escolar",
            "BPChoque/RPon – Batalhão de Polícia Montada"
        ]
    },
    {
        label: "Polícia Civil (Delegacias Circunscricionais)",
        options: [
            "1ª DP – Asa Sul", "2ª DP – Asa Norte", "3ª DP – Cruzeiro", "4ª DP – Guará", "5ª DP – Área Central",
            "6ª DP – Paranoá", "8ª DP – SIA", "9ª DP – Lago Norte", "10ª DP – Lago Sul", "11ª DP – Núcleo Bandeirante",
            "12ª DP – Taguatinga Centro", "13ª DP – Sobradinho", "14ª DP – Gama", "15ª DP – Ceilândia Centro",
            "16ª DP – Planaltina", "17ª DP – Taguatinga Norte", "18ª DP – Brazlândia", "19ª DP – Ceilândia Norte",
            "20ª DP – Gama Oeste", "21ª DP – Taguatinga Sul", "23ª DP – P Sul", "24ª DP – Setor O",
            "26ª DP – Samambaia Norte", "27ª DP – Recanto das Emas", "29ª DP – Riacho Fundo", "30ª DP – São Sebastião",
            "31ª DP – Planaltina", "32ª DP – Samambaia Sul", "33ª DP – Santa Maria", "35ª DP – Sobradinho II",
            "DEAM I – Asa Sul", "DEAM II – Ceilândia", "DCA I – Asa Norte", "DCA II – Taguatinga"
        ]
    },
    {
        label: "Corpo de Bombeiros (CBMDF)",
        options: [
            "1º GBM – Brasília", "2º GBM – Taguatinga", "3º GBM – SIA", "6º GBM – Ceilândia", "7º GBM – Brazlândia",
            "8º GBM – Ceilândia", "9º GBM – Planaltina", "10º GBM – Paranoá", "12º GBM – Samambaia", "13º GBM – Guará",
            "15º GBM – Asa Sul", "16º GBM – Gama", "17º GBM – São Sebastião", "18º GBM – Santa Maria",
            "21º GBM – Riacho Fundo", "22º GBM – Sobradinho", "25º GBM – Águas Claras", "28º GBM – Riacho Fundo II",
            "34º GBM – Lago Norte", "36º GBM – Recanto das Emas", "41º GBM – Ceilândia", "45º GBM – Sudoeste"
        ]
    },
    {
        label: "Órgãos de Trânsito",
        options: ["DETRAN-DF", "DER-DF", "PRF-DF"]
    }
];

export default function Dashboard() {
  const { user, userRole, signOut } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const audioContextRef = useRef(null);
  const prevAlertsRef = useRef([]);

  // Múltiplas janelas ativas
  const [activeWindows, setActiveWindows] = useState([]);
  const [showDetailsModal, setShowDetailsModal] = useState(null);
  const [showResolvedModal, setShowResolvedModal] = useState(null);
  const [validationModalAlert, setValidationModalAlert] = useState(null);
  const [expandedMapId, setExpandedMapId] = useState(null);
  
  // Estados para Compartilhamento em Lote (SIS_GEO)
  const [showShareSelectionModal, setShowShareSelectionModal] = useState(false);
  const [selectedAlertForShare, setSelectedAlertForShare] = useState(null);
  const [selectedAgents, setSelectedAgents] = useState([]);
  const [generatedLinks, setGeneratedLinks] = useState([]); // Array de { name, phone, link }
  const [copiedLink, setCopiedLink] = useState('');
  const [shareError, setShareError] = useState('');
  const [agents, setAgents] = useState([]);
  const [filteredAgents, setFilteredAgents] = useState([]); // Novo estado para filtro
  const [filterUnit, setFilterUnit] = useState(''); // Estado do filtro de unidade
  const [loadingShare, setLoadingShare] = useState(false);

  // Estado para Modal de Chefe de Viatura
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState(null); // ID se estiver editando
  const [newAgent, setNewAgent] = useState({
      name: '',
      matricula: '',
      posto_graduacao: '',
      lotacao: '',
      viatura: '',
      phone: '',
      observacoes: ''
  });

  useEffect(() => {
    fetchAlerts();
    fetchAgents();

    const intervalId = setInterval(() => {
        fetchAlerts();
    }, 5000); 

    const subscription = supabase
      .channel('public:emergency_alerts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergency_alerts' }, (payload) => {
        fetchAlerts();
      })
      .subscribe();
      
    return () => {
      subscription.unsubscribe();
      clearInterval(intervalId);
    };
  }, []);

  // Sincronizar janelas ativas com os dados mais recentes de alerts (Status, Token, etc)
  useEffect(() => {
    if (activeWindows.length === 0) return;

    setActiveWindows(prevWindows => {
        let hasChanges = false;
        const newWindows = prevWindows.map(window => {
            const updatedAlert = alerts.find(a => a.id === window.id);
            if (updatedAlert && updatedAlert.status !== window.status) {
                hasChanges = true;
                return { 
                    ...window, 
                    status: updatedAlert.status,
                    termination_token_attempts: updatedAlert.termination_token_attempts,
                    termination_reason: updatedAlert.termination_reason,
                    termination_photo_url: updatedAlert.termination_photo_url,
                    termination_requested_at: updatedAlert.termination_requested_at
                };
            }
            return window;
        });
        return hasChanges ? newWindows : prevWindows;
    });
  }, [alerts]);

  // Filtro de Agentes por Unidade
  useEffect(() => {
    if (filterUnit) {
        setFilteredAgents(agents.filter(a => a.lotacao === filterUnit));
    } else {
        setFilteredAgents(agents);
    }
  }, [agents, filterUnit]);

  // Alerta Sonoro para novas ocorrências
  const playAlertSound = () => {
    try {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        // Resume context if suspended (common in browsers)
        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        // Som de sirene: Alternando frequências
        const now = ctx.currentTime;
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.1);
        osc.frequency.linearRampToValueAtTime(800, now + 0.2);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.3);
        osc.frequency.linearRampToValueAtTime(800, now + 0.4);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);

        osc.start(now);
        osc.stop(now + 0.5);
    } catch (e) {
        console.error("Erro ao tocar som:", e);
    }
  };

  useEffect(() => {
      // Detectar novas ocorrências ATIVAS
      const newActiveAlerts = alerts.filter(a => a.status === 'active');
      const prevActiveAlerts = prevAlertsRef.current.filter(a => a.status === 'active');
      
      const hasNew = newActiveAlerts.some(na => !prevActiveAlerts.find(pa => pa.id === na.id));
      
      if (hasNew) {
          playAlertSound();
      }
      
      prevAlertsRef.current = alerts;
  }, [alerts]);

  // Monitoramento de localizações para TODAS as janelas ativas
  useEffect(() => {
    if (activeWindows.length === 0) return;

    const subs = activeWindows.map(alert => {
        return supabase
          .channel(`location:${alert.id}`)
          .on('postgres_changes', { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'location_updates',
            filter: `alert_id=eq.${alert.id}`
          }, (payload) => {
            // Atualizar estado da janela específica
            setActiveWindows(prev => prev.map(w => 
                w.id === alert.id 
                ? { ...w, current_lat: payload.new.latitude, current_lng: payload.new.longitude, last_update: payload.new.recorded_at }
                : w
            ));
          })
          .subscribe();
    });

    return () => {
        subs.forEach(sub => sub.unsubscribe());
    };
  }, [activeWindows.length]); // Recriar subs apenas quando adicionar/remover janelas

  // Função auxiliar para Log de Auditoria
  const logOperation = async (action, targetId, metadata = {}) => {
      try {
          await supabase.rpc('log_action', {
              p_action: action,
              p_target_id: targetId,
              p_metadata: metadata
          });
      } catch (err) {
          console.error("Falha silenciosa ao logar auditoria:", err);
      }
  };

  const handleAccept = async (alert) => {
      // Verificar se já está aberto
      if (activeWindows.find(w => w.id === alert.id)) return;

      const now = new Date().toISOString();

      // Adicionar à lista de janelas ativas
      const newWindow = {
          ...alert,
          current_lat: alert.initial_lat,
          current_lng: alert.initial_lng,
          accepted_at: alert.accepted_at || now // Usa o existente ou define agora localmente
      };
      setActiveWindows(prev => [...prev, newWindow]);

      // Atualizar status no banco para 'investigating' e gravar hora do aceite
      if (alert.status === 'active') {
          await supabase
            .from('emergency_alerts')
            .update({ 
                status: 'investigating',
                accepted_at: now
            })
            .eq('id', alert.id);
          
          // Log de Auditoria
          logOperation('ALERT_ACCEPT', alert.id, { 
              prev_status: 'active', 
              new_status: 'investigating',
              timestamp: now
          });

          fetchAlerts(); // Refresh visual
      }
  };

  const handleResolveAlert = async (alert) => {
      try {
          // Verificar status mais recente no banco antes de decidir o fluxo
          const { data: freshAlert, error } = await supabase
            .from('emergency_alerts')
            .select('*')
            .eq('id', alert.id)
            .single();

          if (error) throw error;

          // Se estiver aguardando validação policial (Token), abrir modal específico
          // Isso previne que um delay na UI permita fechar sem token
          if (freshAlert.status === 'waiting_police_validation') {
              setValidationModalAlert(freshAlert);
              return;
          }

          const confirmMessage = "Tem certeza que deseja finalizar este atendimento administrativamente? (Sem validação de token)";
              
          if (!window.confirm(confirmMessage)) return;

          const now = new Date().toISOString();
          const { error: updateError } = await supabase
              .from('emergency_alerts')
              .update({ 
                  status: 'resolved',
                  resolved_at: now,
                  notes: (freshAlert.notes || '') + '\n[Encerramento Administrativo] Finalizado pelo operador.'
              })
              .eq('id', alert.id);

          if (updateError) throw updateError;

          // Log de Auditoria
          logOperation('ALERT_RESOLVE', alert.id, { 
              type: 'ADMIN_FORCE_RESOLVE',
              reason: 'Encerramento Administrativo (Sem token)',
              timestamp: now
          });

          // Fechar janela localmente
          closeWindow(alert.id);
          fetchAlerts(); // Atualizar lista geral
          
      } catch (error) {
          console.error('Erro ao finalizar:', error);
          alert('Erro ao finalizar atendimento: ' + error.message);
      }
  };

  const closeWindow = (alertId) => {
      setActiveWindows(prev => prev.filter(w => w.id !== alertId));
  };

  const fetchAgents = async () => {
      try {
          const { data, error } = await supabase
              .from('authorized_agents')
              // Não embutir share_links nesta consulta: instalações que ainda
              // não têm a FK agent_id fazem toda a lista desaparecer.
              .select('*')
              .order('name', { ascending: true });
          
          if (error) throw error;
          setAgents(data || []);
      } catch (error) {
          console.error('Erro ao buscar chefes de viatura:', error);
          setAgents([]);
      }
  };

  const handleEditAgent = (agent) => {
      setNewAgent({
          name: agent.name,
          matricula: agent.matricula || '',
          posto_graduacao: agent.posto_graduacao || '',
          lotacao: agent.lotacao || '',
          viatura: agent.viatura || '',
          phone: agent.phone,
          observacoes: agent.observacoes || ''
      });
      setEditingAgentId(agent.id);
      setShowAgentModal(true);
      setShowShareSelectionModal(false); // Fechar modal de seleção se estiver aberto
  };

  const handleDeleteAgent = async (agent) => {
      if (!window.confirm(`Tem certeza que deseja excluir ${agent.name}?`)) return;

      try {
          const { error } = await supabase
              .from('authorized_agents')
              .delete()
              .eq('id', agent.id);

          if (error) throw error;
          
          alert('Agente excluído com sucesso!');
          fetchAgents();
      } catch (error) {
          alert('Erro ao excluir agente: ' + error.message);
      }
  };

  const handleOpenShareModal = (alert) => {
      setSelectedAlertForShare(alert);
      setSelectedAgents([]);
      setGeneratedLinks([]);
      setCopiedLink('');
      setShareError('');
      setShowShareSelectionModal(true);
      fetchAgents(); // Recarregar para garantir dados frescos
  };

  const handleToggleAgent = (agentId) => {
      setSelectedAgents(prev => {
          if (prev.includes(agentId)) {
              return prev.filter(id => id !== agentId);
          } else {
              return [...prev, agentId];
          }
      });
  };

  const handleGenerateLinks = async () => {
      if (selectedAgents.length === 0) return;
      setLoadingShare(true);
      setGeneratedLinks([]);
      setShareError('');

      const links = [];
      const failures = [];

      try {
          for (const agentId of selectedAgents) {
              const agent = agents.find(a => a.id === agentId);
              if (!agent) {
                  failures.push('Chefe de viatura não encontrado na lista actual.');
                  continue;
              }

              const { data: token, error } = await supabase
                  .rpc('generate_share_link', { 
                      p_alert_id: selectedAlertForShare.id,
                      p_agent_phone: agent.phone,
                      p_agent_name: agent.name,
                      p_expires_in_hours: 4
                  });

              if (error) {
                  console.error(`Erro ao gerar para ${agent.name}:`, error);
                  failures.push(`${agent.name}: ${error.message}`);
                  continue;
              }

              if (!token || typeof token !== 'string') {
                  failures.push(`${agent.name}: o Supabase não devolveu um token válido.`);
                  continue;
              }

              const baseUrl = window.location.origin;
              links.push({
                  agent_id: agent.id,
                  name: agent.name,
                  phone: agent.phone,
                  link: `${baseUrl}/tracking/${token}`
              });
          }
          setGeneratedLinks(links);
          if (failures.length > 0) {
              setShareError(
                  `${failures.join(' | ')} Execute a migração backend/fix_police_live_link.sql no SQL Editor do Supabase e tente novamente.`
              );
          }
      } catch (err) {
          console.error('Erro ao gerar links:', err);
          setShareError(`Erro ao gerar links: ${err.message}`);
      } finally {
          setLoadingShare(false);
      }
  };

  const sendToWhatsApp = (phone, link) => {
      const text = `Acompanhe a localização em tempo real da viatura/ocorrência: ${link}`;
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const copyShareLink = async (link) => {
      try {
          if (navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(link);
          } else {
              const textArea = document.createElement('textarea');
              textArea.value = link;
              textArea.setAttribute('readonly', '');
              textArea.style.position = 'fixed';
              textArea.style.opacity = '0';
              document.body.appendChild(textArea);
              textArea.select();
              document.execCommand('copy');
              document.body.removeChild(textArea);
          }
          setCopiedLink(link);
          window.setTimeout(() => setCopiedLink(current => current === link ? '' : current), 2500);
      } catch (err) {
          console.error('Erro ao copiar link:', err);
          alert('Não foi possível copiar o link. Seleccione-o manualmente e copie-o.');
      }
  };

  const fetchAlerts = async () => {
    try {
      console.log("Buscando alertas...");
      const { data, error } = await supabase
        .from('emergency_alerts')
        .select(`
            *, 
            users (
                name, 
                role,
                phone_number, 
                email, 
                photo_url, 
                matricula,
                cpf,
                cnh,
                address,
                emergency_contacts,
                car_brand,
                car_model,
                car_plate,
                car_color
            )
        `)
        .order('created_at', { ascending: false });

      if (error) {
          console.error("Erro Supabase:", error);
          throw error;
      }
      console.log("Alertas encontrados:", data?.length, data);
      setAlerts(data || []);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
        case 'resolved': return 'RESOLVIDO';
        case 'active': 
        case 'investigating': 
        case 'waiting_police_validation':
            return 'EM OCORRÊNCIA';
        default: return status.toUpperCase();
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': 
      case 'investigating': 
      case 'waiting_police_validation':
          return 'bg-red-100 text-red-800 animate-pulse'; // Vermelho e Intermitente
      case 'resolved': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getConnectivityBadge = (status) => {
      if (status === 'DEAD_ZONE') {
          return (
              <span className="flex items-center gap-1 bg-gray-800 text-white text-xs px-2 py-0.5 rounded-full animate-pulse border border-gray-600">
                  <AlertTriangle size={10} className="text-yellow-400" />
                  ZONA DE SOMBRA
              </span>
          );
      }
      return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <SuseBrandMark size="sm" className="rounded-xl bg-slate-50 p-0.5 ring-1 ring-slate-200" />
            <div className="flex flex-col">
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              Central de Monitoramento
            </h1>
            <span className="text-xs text-gray-500 font-mono ml-8">SUSE-v1.3.10</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {(userRole === 'admin' || userRole === 'master' || userRole === 'supervisor') && (
              <>
                {(userRole === 'admin' || userRole === 'master' || userRole === 'supervisor') && (
                    <button onClick={() => navigate('/admin/audit')} className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">
                        <Shield size={18} /> Auditoria
                    </button>
                )}
                <button onClick={() => navigate('/admin/users')} className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100">
                    <UserPlus size={18} /> Gestão
                </button>
              </>
            )}
            <div className="text-right">
                <span className="block text-sm font-bold text-gray-900">{ROLE_LABELS[userRole] || userRole}</span>
                <span className="block text-xs text-gray-500">{user?.email}</span>
            </div>
            <button onClick={() => signOut()} className="p-2 text-gray-500 hover:text-red-600 transition-colors">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Área de Trabalho (Grid de Mapas) */}
      {activeWindows.length > 0 && (
          <div className="bg-gray-200 p-4 border-b border-gray-300 shadow-inner overflow-x-auto whitespace-nowrap min-h-[450px]">
              <h2 className="text-sm font-bold text-gray-600 mb-2 uppercase tracking-wide">
                  Atendimentos em Andamento ({activeWindows.length})
              </h2>
              <div className="flex gap-4">
                  {activeWindows.map(activeWindow => (
                      <div key={activeWindow.id} className="inline-block w-[800px] h-[400px] bg-white rounded-lg shadow-xl overflow-hidden border border-gray-300 flex flex-col relative shrink-0">
                          
                          {/* Top Bar: Status e Tempos */}
                          <div className="bg-gray-800 text-white px-4 py-2 flex justify-between items-center h-12">
                              <div className="flex items-center gap-4">
                                  <span className="font-bold text-red-400 uppercase tracking-wider flex items-center gap-1">
                                    <AlertTriangle size={16} /> Emergência
                                  </span>
                                  
                                  {/* Badge de Conectividade (Zona de Sombra) */}
                                  {getConnectivityBadge(activeWindow.connectivity_status)}
                                  
                                  {/* Contador de Espera (Fixo: Accepted - Created) */}
                                  <StaticDuration 
                                    start={activeWindow.created_at} 
                                    end={activeWindow.accepted_at || new Date().toISOString()} 
                                    label="Espera"
                                    icon={Timer}
                                    colorClass="text-yellow-400"
                                  />

                                  {/* Contador de Duração (Progressivo: Now - Created) */}
                                  <ProgressiveTimer 
                                    startTime={activeWindow.created_at} 
                                    label="Duração"
                                    icon={Clock}
                                    colorClass="text-green-400"
                                  />

                                  <button 
                                      onClick={() => handleOpenShareModal(activeWindow)}
                                      className="flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white text-xs px-2 py-1 rounded transition-colors ml-2"
                                      title="Compartilhar Localização"
                                  >
                                      <Share2 size={14} /> Compartilhar
                                  </button>

                                  <button 
                                      onClick={() => handleResolveAlert(activeWindow)}
                                      className={`flex items-center gap-1 text-white text-xs px-2 py-1 rounded transition-colors ml-2 font-bold shadow-sm ${
                                        activeWindow.status === 'waiting_police_validation' 
                                            ? 'bg-yellow-500 hover:bg-yellow-600 animate-pulse text-black border border-yellow-600' 
                                            : 'bg-green-600 hover:bg-green-700'
                                      }`}
                                      title={activeWindow.status === 'waiting_police_validation' ? "Usuário solicitou encerramento (Validar Token)" : "Finalizar Atendimento"}
                                  >
                                      <CheckCircle size={14} /> 
                                      {activeWindow.status === 'waiting_police_validation' ? 'CANCELAMENTO SOLICITADO' : 'Finalizar'}
                                  </button>
                              </div>
                              <button onClick={() => closeWindow(activeWindow.id)} className="text-gray-400 hover:text-white">
                                  <X size={20} />
                              </button>
                          </div>

                          <div className="flex flex-1 h-full overflow-hidden">
                              {/* Coluna da Esquerda: Dados do Solicitante */}
                              <div className="w-1/3 bg-gray-50 border-r border-gray-200 p-4 flex flex-col gap-4 overflow-y-auto whitespace-normal">
                                  <div className="flex flex-col items-center text-center pb-4 border-b border-gray-200">
                                      {activeWindow.users?.photo_url ? (
                                          <img 
                                            src={activeWindow.users.photo_url} 
                                            alt="Foto" 
                                            className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md mb-2"
                                          />
                                      ) : (
                                          <div className="w-24 h-24 rounded-full bg-gray-300 flex items-center justify-center mb-2 border-4 border-white shadow-md">
                                              <User size={40} className="text-gray-500" />
                                          </div>
                                      )}
                                      <h3 className="font-bold text-lg text-gray-900 leading-tight">{activeWindow.users?.name || 'Desconhecido'}</h3>
                                      <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full mt-1">
                                        Matrícula: {activeWindow.users?.matricula || '---'}
                                      </span>
                                  </div>

                                  <div className="space-y-3 text-sm">
                                      <div className="flex items-start gap-2">
                                          <Phone size={16} className="text-gray-400 mt-0.5" />
                                          <div>
                                              <span className="block text-xs text-gray-500">Telefone</span>
                                              <span className="font-medium text-gray-900">{activeWindow.users?.phone_number || 'Não informado'}</span>
                                          </div>
                                      </div>

                                      <div className="flex items-start gap-2 pt-2 border-t border-gray-200">
                                          <Car size={16} className="text-gray-400 mt-0.5" />
                                          <div className="w-full">
                                              <span className="block text-xs text-gray-500 font-bold mb-1">Dados do Veículo</span>
                                              <div className="grid grid-cols-1 gap-1 text-sm">
                                                  <div>
                                                      <span className="text-gray-500 text-xs">Marca/Modelo:</span>
                                                      <span className="block font-medium text-gray-900">{activeWindow.users?.car_brand || '-'} {activeWindow.users?.car_model}</span>
                                                  </div>
                                                  <div className="flex justify-between">
                                                      <div>
                                                          <span className="text-gray-500 text-xs">Placa:</span>
                                                          <span className="block font-medium text-gray-900">{activeWindow.users?.car_plate || '-'}</span>
                                                      </div>
                                                      <div>
                                                          <span className="text-gray-500 text-xs">Cor:</span>
                                                          <span className="block font-medium text-gray-900">{activeWindow.users?.car_color || '-'}</span>
                                                      </div>
                                                  </div>
                                              </div>
                                          </div>
                                      </div>
                                  </div>
                              </div>

                              {/* Coluna da Direita: Mapa */}
                              {/* Lógica de Minimização do Mapa durante Validação */}
                              <div className={`bg-gray-200 relative h-full ${
                                  expandedMapId === activeWindow.id 
                                      ? 'fixed inset-0 z-50 w-full' 
                                      : (validationModalAlert && validationModalAlert.id === activeWindow.id ? 'hidden' : 'w-2/3')
                              }`}>
                                   <button
                                      onClick={() => setExpandedMapId(expandedMapId === activeWindow.id ? null : activeWindow.id)}
                                      className="absolute top-4 right-4 z-[400] bg-white text-gray-800 px-3 py-2 rounded shadow-md font-bold text-xs uppercase hover:bg-gray-50 flex items-center gap-2 border border-gray-300 transition-transform hover:scale-105"
                                   >
                                      {expandedMapId === activeWindow.id ? (
                                          <>
                                              <Minimize2 size={16} /> REDUZIR MAPA
                                          </>
                                      ) : (
                                          <>
                                              <Maximize2 size={16} /> AMPLIAR MAPA
                                          </>
                                      )}
                                   </button>

                                   <TrackingMap 
                                        key={activeWindow.id}
                                        lat={activeWindow.current_lat}
                                        lng={activeWindow.current_lng}
                                        alertId={activeWindow.id}
                                    />
                                    
                                    {/* Footer do Mapa */}
                                    <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm p-2 px-4 border-t border-gray-200 flex justify-between items-center">
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-2 text-xs">
                                                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                                <span className="font-mono text-gray-600">
                                                    {activeWindow.current_lat?.toFixed(5)}, {activeWindow.current_lng?.toFixed(5)}
                                                </span>
                                            </div>
                                            
                                            {/* Botão Ver Detalhes (Olho) */}
                                            <button 
                                                onClick={() => setShowDetailsModal(activeWindow)}
                                                className="group flex items-center gap-1 text-gray-500 hover:text-blue-600 transition-colors relative ml-4"
                                                title="Ver Detalhes"
                                            >
                                                <Eye size={18} />
                                                <span className="text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity absolute left-6 whitespace-nowrap bg-gray-800 text-white px-2 py-1 rounded">
                                                    Ver Detalhes
                                                </span>
                                            </button>
                                        </div>

                                        <span className="text-xs text-gray-500">
                                            Atualizado: {activeWindow.last_update ? new Date(activeWindow.last_update).toLocaleTimeString() : '...'}
                                        </span>
                                    </div>
                              </div>
                              
                              {/* Painel de Substituição do Mapa durante Validação */}
                              {validationModalAlert && validationModalAlert.id === activeWindow.id && (
                                  <div className="w-2/3 h-full bg-gray-100 flex flex-col items-center justify-center p-8 text-center animate-fade-in border-l border-gray-300">
                                      <Map size={64} className="text-gray-300 mb-4" />
                                      <h3 className="text-xl font-bold text-gray-600">Mapa Minimizado</h3>
                                      <p className="text-gray-500 max-w-sm mt-2">
                                          O mapa foi ocultado temporariamente para facilitar a validação dos dados de encerramento.
                                      </p>
                                  </div>
                              )}
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {/* Modal de Detalhes do Motorista */}
      {showDetailsModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-4xl max-h-[90vh] flex flex-col rounded-lg shadow-2xl overflow-hidden animate-fade-in">
                <div className="bg-gray-800 text-white p-4 flex justify-between items-center shrink-0">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <User size={20} /> Detalhes Completos do Motorista
                    </h3>
                    <button onClick={() => setShowDetailsModal(null)} className="text-gray-400 hover:text-white">
                        <X size={24} />
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-gray-200">
                        {showDetailsModal.users?.photo_url ? (
                            <img src={showDetailsModal.users.photo_url} className="w-32 h-32 rounded-full object-cover border-4 border-gray-200 shrink-0" />
                        ) : (
                            <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center shrink-0">
                                <User size={64} className="text-gray-400" />
                            </div>
                        )}
                        <div className="text-center sm:text-left flex-1">
                            <h2 className="text-2xl font-bold text-gray-900">{showDetailsModal.users?.name}</h2>
                            <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                                <span className="text-sm bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-medium">
                                    Matrícula: {showDetailsModal.users?.matricula || '---'}
                                </span>
                                <span className="text-sm bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium">
                                    CPF: {showDetailsModal.users?.cpf || '---'}
                                </span>
                                <span className="text-sm bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium">
                                    CNH: {showDetailsModal.users?.cnh || '---'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Coluna Esquerda: Contato e Endereço */}
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                    <Phone size={16} /> Contato Pessoal
                                </h4>
                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3">
                                    <div>
                                        <span className="text-xs text-gray-500 block">Telefone</span>
                                        <span className="font-medium text-gray-900">{showDetailsModal.users?.phone_number}</span>
                                    </div>
                                    <div>
                                        <span className="text-xs text-gray-500 block">Email</span>
                                        <span className="font-medium text-gray-900 break-all">{showDetailsModal.users?.email}</span>
                                    </div>
                                </div>
                            </div>

                            {showDetailsModal.users?.address && (
                                <div>
                                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                        <MapPin size={16} /> Endereço Residencial
                                    </h4>
                                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm">
                                        <p className="font-bold text-gray-900">
                                            {showDetailsModal.users.address.street}, {showDetailsModal.users.address.number}
                                        </p>
                                        <p className="text-gray-700">
                                            {showDetailsModal.users.address.complement && `${showDetailsModal.users.address.complement} - `}
                                            {showDetailsModal.users.address.neighborhood}
                                        </p>
                                        <p className="text-gray-700">
                                            {showDetailsModal.users.address.city} / {showDetailsModal.users.address.state}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">CEP: {showDetailsModal.users.address.cep}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Coluna Direita: Veículo e Emergência */}
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                    <Car size={16} /> Veículo Cadastrado
                                </h4>
                                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <span className="text-xs text-blue-600 block font-bold">Marca/Modelo</span>
                                            <span className="text-sm font-medium text-gray-900">{showDetailsModal.users?.car_brand} {showDetailsModal.users?.car_model}</span>
                                        </div>
                                        <div>
                                            <span className="text-xs text-blue-600 block font-bold">Placa</span>
                                            <span className="text-sm font-medium text-gray-900">{showDetailsModal.users?.car_plate}</span>
                                        </div>
                                        <div>
                                            <span className="text-xs text-blue-600 block font-bold">Cor</span>
                                            <span className="text-sm font-medium text-gray-900">{showDetailsModal.users?.car_color}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {showDetailsModal.users?.emergency_contacts && showDetailsModal.users.emergency_contacts.length > 0 && (
                                <div>
                                    <h4 className="text-sm font-bold text-red-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                                        <AlertTriangle size={16} /> Contatos de Emergência
                                    </h4>
                                    <div className="space-y-3">
                                        {showDetailsModal.users.emergency_contacts.map((contact, idx) => (
                                            <div key={idx} className="bg-red-50 p-3 rounded-lg border border-red-100 text-sm">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="font-bold text-gray-900">{contact.name}</span>
                                                    <span className="text-xs font-bold text-red-600 bg-white px-2 py-0.5 rounded-full border border-red-100">
                                                        {contact.relationship}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-gray-700 mb-1">
                                                    <Phone size={12} /> {contact.phone}
                                                </div>
                                                {contact.address && (
                                                    <div className="flex items-start gap-2 text-gray-600 text-xs border-t border-red-100 pt-1 mt-1">
                                                        <MapPin size={12} className="shrink-0 mt-0.5" /> {contact.address}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                
                <div className="bg-gray-50 p-4 flex justify-end shrink-0 border-t border-gray-200">
                    <button onClick={() => setShowDetailsModal(null)} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 font-medium transition-colors">
                        Fechar
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Modal de Validação de Encerramento (Token) */}
      {validationModalAlert && (
          <ValidationModal 
              alert={validationModalAlert}
              // Passar coordenadas atualizadas se disponíveis na janela ativa, senão usa as iniciais
              currentLat={activeWindows.find(w => w.id === validationModalAlert.id)?.current_lat || validationModalAlert.initial_lat}
              currentLng={activeWindows.find(w => w.id === validationModalAlert.id)?.current_lng || validationModalAlert.initial_lng}
              isOpen={true}
              onClose={() => setValidationModalAlert(null)}
              onSuccess={(updatedAlert) => {
                  if (updatedAlert && updatedAlert.status === 'resolved') {
                      logOperation('ALERT_RESOLVE', updatedAlert.id, { 
                          type: 'ADMIN_TOKEN_VALIDATED',
                          timestamp: new Date().toISOString()
                      });
                      closeWindow(updatedAlert.id);
                      fetchAlerts();
                  }
                  setValidationModalAlert(null);
              }}
          />
      )}

      {/* Modal de Ocorrência Finalizada (Read-Only) */}
      <ResolvedAlertModal 
          alert={showResolvedModal}
          isOpen={!!showResolvedModal}
          onClose={() => {
              if (showResolvedModal) {
                  logOperation('ALERT_VIEW_HISTORY', showResolvedModal.id, { 
                      action: 'view_resolved_details' 
                  });
              }
              setShowResolvedModal(null);
          }}
      />

      {/* Modal de Compartilhamento em Lote */}
      {showShareSelectionModal && (
          <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-fade-in border border-gray-200 flex flex-col max-h-[90vh]">
                  <div className="bg-gradient-to-r from-blue-900 to-blue-800 text-white p-4 flex justify-between items-center shrink-0">
                      <h3 className="font-bold text-lg flex items-center gap-2">
                          <Share2 size={20} /> Compartilhar com Chefes de Viatura
                      </h3>
                      <button onClick={() => setShowShareSelectionModal(false)} className="text-blue-200 hover:text-white transition-colors">
                          <X size={24} />
                      </button>
                  </div>
                  
                  <div className="flex-1 overflow-hidden flex flex-col p-6">
                      {shareError && (
                          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                              <p className="font-bold">Não foi possível criar o link.</p>
                              <p className="mt-1 break-words">{shareError}</p>
                          </div>
                      )}
                      {generatedLinks.length > 0 ? (
                          <div className="space-y-4 overflow-y-auto flex-1">
                              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                                  <CheckCircle className="text-green-600" size={24} />
                                  <div>
                                      <h4 className="font-bold text-green-900">Links Gerados com Sucesso!</h4>
                                      <p className="text-green-700 text-sm">Envie os links individualmente abaixo.</p>
                                  </div>
                              </div>
                              
                              <div className="grid gap-3">
                                  {generatedLinks.map((item, idx) => (
                                      <div key={idx} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm flex flex-col gap-3">
                                          <div className="min-w-0">
                                              <p className="font-bold text-gray-900">{item.name}</p>
                                              <p className="text-xs text-gray-500">{item.phone}</p>
                                              <p className="mt-2 text-xs text-blue-800 bg-blue-50 border border-blue-100 rounded p-2 break-all select-all" title="Link de geolocalização em tempo real">
                                                  {item.link}
                                              </p>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-end gap-2">
                                              <button
                                                  onClick={() => copyShareLink(item.link)}
                                                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors shadow-sm ${copiedLink === item.link ? 'bg-green-600 text-white' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
                                              >
                                                  {copiedLink === item.link ? <CheckCircle size={16} /> : <Copy size={16} />}
                                                  {copiedLink === item.link ? 'Copiado' : 'Copiar link'}
                                              </button>
                                          <button 
                                              onClick={() => sendToWhatsApp(item.phone, item.link)}
                                              className="flex items-center gap-2 bg-[#25D366] text-white px-4 py-2 rounded-lg hover:bg-[#128C7E] font-medium transition-colors shadow-sm"
                                          >
                                              <Share2 size={16} /> Enviar WhatsApp
                                          </button>
                                          </div>
                                      </div>
                                  ))}
                              </div>

                              <button 
                                  onClick={() => {
                                      setGeneratedLinks([]);
                                      setShowShareSelectionModal(false);
                                  }}
                                  className="w-full mt-4 bg-gray-200 text-gray-800 py-3 rounded-lg hover:bg-gray-300 font-medium transition-colors"
                              >
                                  Fechar
                              </button>
                          </div>
                      ) : (
                          <div className="flex flex-col h-full">
                              <div className="flex flex-col gap-3 mb-4">
                                  <div className="flex justify-between items-center">
                                      <p className="text-gray-600">Selecione os chefes de viatura que receberão o link:</p>
                                      <button 
                                          onClick={() => {
                                              setShowShareSelectionModal(false);
                                              setNewAgent({ name: '', matricula: '', posto_graduacao: '', lotacao: '', viatura: '', phone: '', observacoes: '' });
                                              setEditingAgentId(null);
                                              setShowAgentModal(true);
                                          }}
                                          className="flex items-center gap-1 bg-blue-100 text-blue-800 px-3 py-1.5 rounded-md hover:bg-blue-200 text-sm font-medium transition-colors"
                                      >
                                          <Plus size={16} /> Novo Chefe
                                      </button>
                                  </div>
                                  
                                  {/* Filtro de Unidade */}
                                  <select
                                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2 text-sm"
                                      value={filterUnit}
                                      onChange={(e) => setFilterUnit(e.target.value)}
                                  >
                                      <option value="">Todas as Unidades (Mostrar Todos)</option>
                                      {SECURITY_UNITS.map((group, idx) => (
                                          <optgroup key={idx} label={group.label}>
                                              {group.options.map((unit) => (
                                                  <option key={unit} value={unit}>{unit}</option>
                                              ))}
                                          </optgroup>
                                      ))}
                                  </select>
                              </div>
                              
                              <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg bg-gray-50 p-2 space-y-2">
                                  {filteredAgents.length === 0 ? (
                                      <p className="text-center text-gray-500 py-8">
                                          {filterUnit ? 'Nenhum chefe nesta unidade.' : 'Nenhum chefe de viatura cadastrado.'}
                                      </p>
                                  ) : (
                                      filteredAgents.map(agent => {
                                          const hasLinks = agent.share_links && agent.share_links[0]?.count > 0;
                                          return (
                                              <div key={agent.id} className="flex items-center gap-2 p-3 bg-white rounded-md border border-gray-200 hover:border-blue-400 transition-colors group">
                                                  <label className="flex items-center gap-3 flex-1 cursor-pointer">
                                                      <input 
                                                          type="checkbox"
                                                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                                          checked={selectedAgents.includes(agent.id)}
                                                          onChange={() => handleToggleAgent(agent.id)}
                                                      />
                                                      <div className="flex-1">
                                                          <div className="flex justify-between">
                                                              <span className="font-bold text-gray-900">{agent.name}</span>
                                                              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{agent.posto_graduacao || 'Agente'}</span>
                                                          </div>
                                                          <div className="flex justify-between mt-1">
                                                              <span className="text-xs text-gray-500">{agent.lotacao} - {agent.viatura}</span>
                                                              <span className="text-xs text-gray-400">{agent.phone}</span>
                                                          </div>
                                                      </div>
                                                  </label>
                                                  
                                                  <div className="flex items-center gap-1 border-l pl-2 ml-2 border-gray-200">
                                                      <button 
                                                          onClick={(e) => { e.stopPropagation(); handleEditAgent(agent); }}
                                                          disabled={hasLinks}
                                                          className={`p-1.5 rounded transition-colors ${hasLinks ? 'text-gray-300 cursor-not-allowed' : 'text-blue-500 hover:bg-blue-50 hover:text-blue-700'}`}
                                                          title={hasLinks ? "Não é possível editar: agente já recebeu links" : "Editar"}
                                                      >
                                                          <Edit size={16} />
                                                      </button>
                                                      <button 
                                                          onClick={(e) => { e.stopPropagation(); handleDeleteAgent(agent); }}
                                                          disabled={hasLinks}
                                                          className={`p-1.5 rounded transition-colors ${hasLinks ? 'text-gray-300 cursor-not-allowed' : 'text-red-500 hover:bg-red-50 hover:text-red-700'}`}
                                                          title={hasLinks ? "Não é possível excluir: agente já recebeu links" : "Excluir"}
                                                      >
                                                          <Trash2 size={16} />
                                                      </button>
                                                  </div>
                                              </div>
                                          );
                                      })
                                  )}
                              </div>
                              
                              <div className="pt-4 mt-auto border-t border-gray-200 flex justify-end gap-3">
                                  <button 
                                      onClick={() => setShowShareSelectionModal(false)}
                                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 font-medium transition-colors"
                                  >
                                      Cancelar
                                  </button>
                                  <button 
                                      onClick={handleGenerateLinks}
                                      disabled={selectedAgents.length === 0 || loadingShare}
                                      className="px-6 py-2 bg-blue-900 text-white rounded-md hover:bg-blue-800 font-medium transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                  >
                                      {loadingShare ? (
                                          <>
                                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                              Gerando...
                                          </>
                                      ) : (
                                          <>
                                              <Share2 size={18} />
                                              Gerar Links ({selectedAgents.length})
                                          </>
                                      )}
                                  </button>
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Modal de Chefe de Viatura */}
      {showAgentModal && (
        <div className="fixed inset-0 bg-black/60 z-[10000] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-fade-in border border-gray-200">
                <div className="bg-gray-800 text-white p-4 flex justify-between items-center">
                    <h3 className="font-bold text-lg flex items-center gap-2">
                        <UserPlus size={20} /> {editingAgentId ? 'Editar Chefe de Viatura' : 'Cadastrar Chefe de Viatura'}
                    </h3>
                    <button onClick={() => { setShowAgentModal(false); setEditingAgentId(null); setNewAgent({ name: '', matricula: '', posto_graduacao: '', lotacao: '', viatura: '', phone: '', observacoes: '' }); }} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>
                
                <form onSubmit={async (e) => {
                    e.preventDefault();
                    setSavingAgent(true);
                    try {
                        const normalizedPhone = newAgent.phone.startsWith('55')
                            ? newAgent.phone
                            : `55${newAgent.phone}`;
                        const agentPayload = {
                            name: newAgent.name.trim(),
                            matricula: newAgent.matricula.trim(),
                            posto_graduacao: newAgent.posto_graduacao,
                            lotacao: newAgent.lotacao,
                            viatura: newAgent.viatura.trim(),
                            phone: normalizedPhone,
                            observacoes: newAgent.observacoes.trim(),
                            organization: newAgent.lotacao
                        };
                        let savedAgent;

                        if (editingAgentId) {
                            // Actualizar e devolver a linha confirmada pelo Supabase.
                            const { data, error } = await supabase.from('authorized_agents')
                                .update(agentPayload)
                                .eq('id', editingAgentId)
                                .select('*')
                                .single();
                            if (error) throw error;
                            savedAgent = data;
                        } else {
                            // Inserir e devolver a linha confirmada pelo Supabase.
                            const { data, error } = await supabase.from('authorized_agents')
                                .insert(agentPayload)
                                .select('*')
                                .single();
                            if (error) throw error;
                            savedAgent = data;
                        }

                        if (!savedAgent?.id) {
                            throw new Error('O Supabase não confirmou o registo. Execute a migração de authorized_agents e tente novamente.');
                        }

                        alert(editingAgentId ? 'Agente atualizado com sucesso!' : 'Agente salvo com sucesso!');
                        setShowAgentModal(false);
                        setEditingAgentId(null);
                        setNewAgent({ name: '', matricula: '', posto_graduacao: '', lotacao: '', viatura: '', phone: '', observacoes: '' });
                        await fetchAgents(); // Actualizar lista após confirmação
                    } catch (err) {
                        console.error('Erro ao persistir chefe de viatura:', err);
                        alert('Não foi possível guardar o chefe de viatura. ' + err.message);
                    } finally {
                        setSavingAgent(false);
                    }
                }} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
                            <input 
                                type="text" 
                                required
                                value={newAgent.name}
                                onChange={(e) => setNewAgent({...newAgent, name: e.target.value})}
                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Matrícula</label>
                            <input 
                                type="text" 
                                required
                                value={newAgent.matricula}
                                onChange={(e) => setNewAgent({...newAgent, matricula: e.target.value})}
                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Posto/Graduação</label>
                            <select 
                                required
                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                                value={newAgent.posto_graduacao} 
                                onChange={e => setNewAgent({...newAgent, posto_graduacao: e.target.value})}
                            >
                                <option value="">Selecione...</option>
                                <option value="Soldado">Soldado</option>
                                <option value="Cabo">Cabo</option>
                                <option value="Sargento">Sargento</option>
                                <option value="Subtenente">Subtenente</option>
                                <option value="Aspirante">Aspirante</option>
                                <option value="Tenente">Tenente</option>
                                <option value="Capitão">Capitão</option>
                                <option value="Major">Major</option>
                                <option value="Tenente-Coronel">Tenente-Coronel</option>
                                <option value="Coronel">Coronel</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Batalhão (Lotação)</label>
                            <select 
                                required
                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                                value={newAgent.lotacao} 
                                onChange={e => setNewAgent({...newAgent, lotacao: e.target.value})}
                            >
                                <option value="">Selecione o Batalhão...</option>
                                {SECURITY_UNITS.map((group, idx) => (
                                    <optgroup key={idx} label={group.label}>
                                        {group.options.map((unit) => (
                                            <option key={unit} value={unit}>{unit}</option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Viatura</label>
                            <input 
                                type="text" 
                                value={newAgent.viatura}
                                onChange={(e) => setNewAgent({...newAgent, viatura: e.target.value})}
                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Telefone (WhatsApp)</label>
                            <input 
                                type="tel" 
                                required
                                placeholder="61999999999"
                                value={newAgent.phone}
                                onChange={(e) => {
                                    // Remove tudo que não for número
                                    let val = e.target.value.replace(/\D/g, '');
                                    
                                    // Limite máximo para evitar erros (DDD + 9 + 8 dígitos = 11)
                                    if (val.length > 11) val = val.slice(0, 11);
                                    
                                    // Limite máximo para evitar erros (DDD + 9 + 8 dígitos = 11)
                                    if (val.length > 11) val = val.slice(0, 11);
                                    
                                    setNewAgent({...newAgent, phone: val});
                                }}
                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Digite apenas números com DDD (ex: 61999999999). O código 55 será adicionado automaticamente.
                            </p>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
                        <textarea 
                            value={newAgent.observacoes}
                            onChange={(e) => setNewAgent({...newAgent, observacoes: e.target.value})}
                            rows={3}
                            className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
                        />
                    </div>
                    
                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                        <button 
                            type="button"
                            onClick={() => { setShowAgentModal(false); setEditingAgentId(null); setNewAgent({ name: '', matricula: '', posto_graduacao: '', lotacao: '', viatura: '', phone: '', observacoes: '' }); }} 
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 font-medium transition-colors"
                        >
                            Cancelar
                        </button>
                        <button 
                            type="submit"
                            disabled={savingAgent}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                            <Save size={18} />
                            {savingAgent ? 'Salvando...' : (editingAgentId ? 'Atualizar Chefe de Viatura' : 'Salvar Chefe de Viatura')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Lista de Alertas */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-medium text-gray-900">Fila de Alertas</h2>
            <button 
                onClick={() => setShowAgentModal(true)}
                className="flex items-center gap-2 bg-blue-900 text-white px-3 py-2 rounded-md hover:bg-blue-800 shadow-sm text-sm font-medium transition-colors"
            >
                <UserPlus size={16} /> Novo Chefe de Viatura
            </button>
          </div>
          
          {loading ? (
            <div className="p-8 text-center text-gray-500">Carregando alertas...</div>
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-2">
              <CheckCircle className="text-green-500 w-12 h-12" />
              <p>Nenhum alerta ativo.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Conexão</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">USUÁRIO</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Horário</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ação</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Compartilhamento</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {alerts.map((alert) => (
                    <tr key={alert.id} className={`hover:bg-gray-50 ${activeWindows.find(w => w.id === alert.id) ? 'bg-blue-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(alert.status)}`}>
                          {getStatusLabel(alert.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                          {alert.connectivity_status === 'DEAD_ZONE' ? (
                              <span className="text-xs font-bold text-gray-600 bg-gray-200 px-2 py-1 rounded flex items-center gap-1 w-fit">
                                  <AlertTriangle size={12} /> Sombra
                              </span>
                          ) : (
                              <span className="text-xs font-bold text-green-600 bg-green-100 px-2 py-1 rounded flex items-center gap-1 w-fit">
                                  <CheckCircle size={12} /> Online
                              </span>
                          )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{alert.users?.name || 'Desconhecido'}</div>
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                            {alert.users ? (alert.users.role === 'passenger' ? 'PASSAGEIRO' : 'CONDUTOR') : '-'}
                        </div>
                        <div className="text-sm text-gray-500">{alert.users?.phone_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {alert.trigger_type === 'voice' ? '🗣️ Voz' : '🔴 Botão'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(alert.created_at).toLocaleTimeString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {activeWindows.find(w => w.id === alert.id) ? (
                            <span className="bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1 text-xs uppercase font-bold shadow-sm animate-pulse">
                                <AlertTriangle size={14} /> Em Ocorrência
                            </span>
                        ) : alert.status === 'resolved' ? (
                            <button 
                                onClick={() => setShowResolvedModal(alert)}
                                className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 flex items-center gap-1 text-xs uppercase font-bold shadow-sm"
                            >
                              <CheckCircle size={14} /> 
                              {alert.notes?.includes('[Encerramento Administrativo]') ? 'FINALIZADO OPERADOR' : 'FINALIZADO CONDUTOR'}
                            </button>
                        ) : (
                            <button 
                                onClick={() => handleAccept(alert)}
                                className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 flex items-center gap-1 text-xs uppercase font-bold shadow-sm animate-pulse"
                            >
                              <Play size={14} /> Assumir
                            </button>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button 
                              onClick={() => handleOpenShareModal(alert)}
                              className="text-gray-600 hover:text-blue-600 flex items-center gap-1 transition-colors"
                              title="Compartilhar com Chefes de Viatura"
                          >
                              <Share2 size={18} />
                              <span className="text-xs">Enviar Link</span>
                          </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
