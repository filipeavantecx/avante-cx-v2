import { HeartHandshake } from 'lucide-react'

export default function AvantePsiPage(){
  return <section className="page">
    <div className="page-header"><div><span className="eyebrow">BENEFÍCIOS AVANTE</span><h1>AVANTE PSI</h1><p>Uma extensão do compromisso com o cuidado e o desenvolvimento humano.</p></div><HeartHandshake size={32}/></div>
    <div className="card"><h2>Contratação direta com psicólogos parceiros</h2><p>Pacientes e psicólogos acessam o AVANTE PSI diretamente, com credenciais próprias. Os psicólogos administram seus próprios horários e atendimentos no ambiente independente; as condições financeiras são negociadas fora da plataforma.</p><p>A AVANTE não cobra comissão ou mensalidade e não recebe valores das consultas. Dados de pacientes, sessões e prontuários não são exibidos neste aplicativo administrativo.</p>
    <p><a className="primary" href="https://psi.avantecx.com.br/" target="_blank" rel="noopener noreferrer">Abrir AVANTE PSI</a></p></div>
  </section>
}
