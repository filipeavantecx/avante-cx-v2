import { useEffect, useMemo, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import {
  apiFetch,
  listarUsuariosCrm,
  criarUsuarioCrm,
  atualizarUsuarioCrm,
  redefinirSenhaUsuarioCrm,
  atualizarFuncionario
} from '../services/api'
import Avatar, { getPhotoSource, imageFileToOptimizedDataUrl } from '../components/Avatar'

const perms=[
  'PODE_DASHBOARD','PODE_CLIENTES','PODE_CLIENTES_FOTOS','PODE_PORTAL_CLIENTES','PODE_CLIENTE_360',
  'PODE_JORNADA','PODE_FUNIL','PODE_FINANCEIRO','PODE_PRODUTOS','PODE_AGENDA',
  'PODE_ANIVERSARIANTES','PODE_CHAT','PODE_WHATSAPP','PODE_FUNCIONARIOS','PODE_PONTO',
  'PODE_RELATORIOS','PODE_METAS','PODE_AVANTE_IA','PODE_CONFIGURACOES','PODE_USUARIOS','PODE_SEGURANCA'
]

const rotulosPermissoes={
  PODE_DASHBOARD:'Dashboard',
  PODE_CLIENTES:'Clientes',
  PODE_CLIENTES_FOTOS:'Fotos dos Clientes',
  PODE_PORTAL_CLIENTES:'Portal do Cliente',
  PODE_CLIENTE_360:'Cliente 360°',
  PODE_JORNADA:'Jornada',
  PODE_FUNIL:'Funil Comercial',
  PODE_FINANCEIRO:'Financeiro',
  PODE_PRODUTOS:'Produtos / Serviços',
  PODE_AGENDA:'Agenda',
  PODE_ANIVERSARIANTES:'Aniversariantes',
  PODE_CHAT:'Chat',
  PODE_WHATSAPP:'WhatsApp',
  PODE_FUNCIONARIOS:'Funcionários',
  PODE_PONTO:'Ponto AVANTE',
  PODE_RELATORIOS:'Relatórios',
  PODE_METAS:'Metas',
  PODE_AVANTE_IA:'AVANTE IA',
  PODE_CONFIGURACOES:'Configurações',
  PODE_USUARIOS:'Usuários e Acessos',
  PODE_SEGURANCA:'Segurança'
}

const basePerms=(v=false)=>Object.fromEntries(perms.map(p=>[p,v]))
const herdar=(base,extras={})=>({...basePerms(false),...base,...extras})

const perfilPadrao={
  ADMINISTRADOR:basePerms(true),
  GESTOR:herdar(basePerms(true),{PODE_USUARIOS:false,PODE_SEGURANCA:false}),
  MENTOR:herdar({},{
    PODE_DASHBOARD:true,PODE_CLIENTES:true,PODE_CLIENTES_FOTOS:true,PODE_PORTAL_CLIENTES:true,PODE_CLIENTE_360:true,
    PODE_JORNADA:true,PODE_FUNIL:true,PODE_PRODUTOS:true,PODE_AGENDA:true,PODE_ANIVERSARIANTES:true,
    PODE_CHAT:true,PODE_WHATSAPP:true,PODE_AVANTE_IA:true
  }),
  FINANCEIRO:herdar({},{
    PODE_DASHBOARD:true,PODE_FINANCEIRO:true,PODE_AGENDA:true,PODE_CHAT:true,PODE_WHATSAPP:true,
    PODE_RELATORIOS:true,PODE_METAS:true,PODE_AVANTE_IA:true
  }),
  COLABORADOR:herdar({},{
    PODE_DASHBOARD:true,PODE_CLIENTES:true,PODE_CLIENTES_FOTOS:true,PODE_PORTAL_CLIENTES:true,PODE_CLIENTE_360:true,
    PODE_JORNADA:true,PODE_FUNIL:true,PODE_AGENDA:true,PODE_ANIVERSARIANTES:true,PODE_CHAT:true,PODE_WHATSAPP:true,PODE_AVANTE_IA:true
  }),
  VISUALIZADOR:herdar({},{
    PODE_DASHBOARD:true,PODE_CLIENTES:true,PODE_CLIENTES_FOTOS:true,PODE_PORTAL_CLIENTES:true,PODE_CLIENTE_360:true,
    PODE_AGENDA:true,PODE_ANIVERSARIANTES:true,PODE_CHAT:true,PODE_WHATSAPP:true,PODE_RELATORIOS:true,PODE_METAS:true,PODE_AVANTE_IA:true
  })
}

const permissoesFinanceirasOcultas=new Set(['PODE_FINANCEIRO','PODE_RELATORIOS','PODE_METAS'])

function permissoesSegurasPorPerfil(perfil,permissoes={}){
  const normalizadas={...permissoes}
  if(String(perfil||'').toUpperCase()==='COLABORADOR'){
    permissoesFinanceirasOcultas.forEach(p=>{normalizadas[p]=false})
  }
  return normalizadas
}

const criarNovo=()=>({
  nome:'',
  email:'',
  login:'',
  perfil:'GESTOR',
  status:'ATIVO',
  idFuncionario:'',
  cidadeClientesPermitida:'',
  ufClientesPermitida:'',
  senhaTemporaria:'',
  fotoPreview:'',
  fotoPendente:'',
  removerFoto:false,
  permissoes:{...perfilPadrao.GESTOR}
})

export default function UsuariosPage(){
  const [d,setD]=useState({usuarios:[],perfis:[],funcionarios:[]})
  const [q,setQ]=useState('')
  const [ed,setEd]=useState(null)
  const [erro,setErro]=useState('')

  async function load(){
    try{
      setErro('')

      const [r,restricoesR]=await Promise.all([
        listarUsuariosCrm(),
        apiFetch('/restricoes-clientes')
      ])

      const funcionarios=r.funcionarios||[]
      const porId=new Map(
        funcionarios.map(f=>[
          String(f.FUNCIONARIO_ID||f.funcionario_id||f.id||''),
          f
        ])
      )

      const restricoesMap=new Map(
        (restricoesR.restricoes||[]).map(item=>[
          String(item.usuarioId||''),
          item
        ])
      )

      const usuarios=(r.usuarios||[]).map(x=>{
        const usuarioId=x.USUARIO_ID||x.usuario_id||x.id
        const idFuncionario=x.ID_FUNCIONARIO||x.id_funcionario||''
        const funcionario=porId.get(String(idFuncionario))||{}
        const foto=getPhotoSource(x)||getPhotoSource(funcionario)
        const restricao=restricoesMap.get(String(usuarioId))||{}

        return {
          raw:x,
          usuarioId,
          nome:x.NOME||x.nome,
          email:x.EMAIL||x.email,
          login:x.LOGIN||x.login,
          perfil:x.PERFIL||x.perfil,
          status:x.STATUS||x.status,
          idFuncionario,
          cidadeClientesPermitida:
            restricao.cidadeClientesPermitida||'',
          ufClientesPermitida:
            restricao.ufClientesPermitida||'',
          primeiroAcesso:
            x.PRIMEIRO_ACESSO??x.primeiro_acesso,
          temSenha:
            x.TEM_SENHA??x.tem_senha,
          ultimoAcesso:
            x.ULTIMO_ACESSO||x.ultimo_acesso,
          foto,
          permissoes:Object.fromEntries(
            perms.map(p=>[
              p,
              x[p]===true||x[p.toLowerCase()]===true
            ])
          )
        }
      })

      setD({...r,funcionarios,usuarios})
    }catch(e){
      setErro(e.message)
    }
  }

  useEffect(()=>{load()},[])

  const lista=useMemo(
    ()=>(d.usuarios||[])
      .filter(x=>
        JSON.stringify(x)
          .toLowerCase()
          .includes(q.toLowerCase())
      ),
    [d,q]
  )

  function mudarPerfil(perfil){
    const base=
      perfilPadrao[perfil]||
      perfilPadrao.VISUALIZADOR

    setEd({
      ...ed,
      perfil,
      permissoes:permissoesSegurasPorPerfil(perfil,{...base})
    })
  }

  async function selecionarFoto(event){
    const file=event.target.files?.[0]
    if(!file)return

    try{
      const dataUrl=
        await imageFileToOptimizedDataUrl(
          file,
          {maxSize:360,quality:.76}
        )

      setEd(v=>({
        ...v,
        fotoPreview:dataUrl,
        fotoPendente:dataUrl,
        removerFoto:false
      }))
    }catch(e){
      setErro(e.message)
      event.target.value=''
    }
  }

  async function salvarRestricao(usuarioId){
    if(!usuarioId)return

    await apiFetch(
      `/restricoes-clientes/${encodeURIComponent(usuarioId)}`,
      {
        method:'PUT',
        body:JSON.stringify({
          cidade:
            String(
              ed.cidadeClientesPermitida||''
            ).trim(),
          uf:
            String(
              ed.ufClientesPermitida||''
            )
              .trim()
              .toUpperCase()
        })
      }
    )
  }

  async function save(){
    try{
      setErro('')

      const id=ed.usuarioId

      const permissoesFinais=permissoesSegurasPorPerfil(ed.perfil,ed.permissoes||{})

      const payload={
        nome:ed.nome,
        email:ed.email,
        login:ed.login,
        perfil:ed.perfil,
        status:ed.status,
        idFuncionario:ed.idFuncionario,
        senhaTemporaria:
          ed.senhaTemporaria||'',
        ...permissoesFinais
      }

      if(ed.fotoPendente || ed.removerFoto){
        payload.fotoUrl=
          ed.removerFoto
            ? ''
            : ed.fotoPendente
      }

      const resposta=
        id
          ? await atualizarUsuarioCrm(id,payload)
          : await criarUsuarioCrm(payload)

      const usuarioIdSalvo=
        id||
        resposta?.usuario?.USUARIO_ID||
        resposta?.usuario?.usuario_id||
        resposta?.usuario?.id

      if(!usuarioIdSalvo){
        throw new Error(
          'Usuário salvo, mas não foi possível identificar o ID para gravar a restrição de cidade.'
        )
      }

      await salvarRestricao(usuarioIdSalvo)

      if(
        ed.idFuncionario&&
        (ed.fotoPendente||ed.removerFoto)
      ){
        await atualizarFuncionario(
          ed.idFuncionario,
          {
            foto_data_url:
              ed.removerFoto
                ? ''
                : ed.fotoPendente
          }
        )
      }

      setEd(null)
      await load()

    }catch(e){
      setErro(e.message)
    }
  }

  async function senha(x){
    if(
      !confirm(
        'Gerar uma nova senha temporária para este usuário?'
      )
    )return

    try{
      const r=
        await redefinirSenhaUsuarioCrm(
          x.usuarioId
        )

      alert(
        'Nova senha temporária: '+
        (
          r.senhaTemporaria||
          'gerada com sucesso'
        )
      )

    }catch(e){
      setErro(e.message)
    }
  }

  return <>
    <div className="page-heading row-between">
      <div>
        <span className="eyebrow">SEGURANÇA 3.0</span>
        <h1>Usuários e Acessos</h1>
        <p>
          Perfis, foto, vínculo com funcionário, permissões
          e restrição de clientes por cidade.
        </p>
      </div>

      <button
        className="btn-primary"
        onClick={()=>setEd(criarNovo())}
      >
        + Novo usuário
      </button>
    </div>

    {erro&&
      <div className="error-box">
        {erro}
      </div>
    }

    <div className="kpi-grid compact user-kpis">
      <article className="kpi-card">
        <span>Total</span>
        <strong>{d.usuarios.length}</strong>
        <small>Usuários cadastrados</small>
      </article>

      <article className="kpi-card">
        <span>Ativos</span>
        <strong>
          {d.usuarios.filter(
            x=>
              String(x.status)
                .toUpperCase()!=='INATIVO'
          ).length}
        </strong>
        <small>Acesso liberado</small>
      </article>

      <article className="kpi-card">
        <span>Administradores</span>
        <strong>
          {d.usuarios.filter(
            x=>x.perfil==='ADMINISTRADOR'
          ).length}
        </strong>
        <small>Acesso total</small>
      </article>

      <article className="kpi-card">
        <span>Primeiro acesso</span>
        <strong>
          {d.usuarios.filter(
            x=>x.primeiroAcesso===true
          ).length}
        </strong>
        <small>Senha temporária</small>
      </article>
    </div>

    <article className="panel">
      <input
        className="search-input"
        placeholder="Buscar usuário..."
        value={q}
        onChange={e=>setQ(e.target.value)}
      />

      <div className="data-table">
        <div className="table-row table-head">
          <span>Usuário</span>
          <span>Login</span>
          <span>Perfil / status</span>
          <span>Senha / último acesso</span>
          <span>Ações</span>
        </div>

        {lista.map(x=>
          <div
            className="table-row"
            key={x.usuarioId}
          >
            <span className="person-cell">
              <Avatar
                name={x.nome}
                src={x.foto}
                size="sm"
              />

              <span>
                <b>{x.nome}</b>
                <small>{x.email}</small>
                {(x.cidadeClientesPermitida||x.ufClientesPermitida)&&
                  <small>
                    Clientes: {
                      x.cidadeClientesPermitida||'Todas as cidades'
                    }{
                      x.ufClientesPermitida
                        ? ` - ${x.ufClientesPermitida}`
                        : ''
                    }
                  </small>
                }
              </span>
            </span>

            <span>{x.login}</span>

            <span>
              {x.perfil}
              <small>{x.status}</small>
            </span>

            <span>
              {
                x.temSenha
                  ?(
                    x.primeiroAcesso
                      ?'Temporária'
                      :'Definida'
                  )
                  :'Não cadastrada'
              }

              <small>
                {
                  x.ultimoAcesso
                    ?new Date(
                      x.ultimoAcesso
                    ).toLocaleString('pt-BR')
                    :'Sem acesso registrado'
                }
              </small>
            </span>

            <span className="actions">
              <button
                onClick={()=>
                  setEd({
                    ...x,
                    senhaTemporaria:'',
                    fotoPreview:x.foto||'',
                    fotoPendente:'',
                    removerFoto:false
                  })
                }
              >
                Editar
              </button>

              <button
                onClick={()=>senha(x)}
              >
                Senha
              </button>
            </span>
          </div>
        )}
      </div>
    </article>

    {ed&&
      <div className="modal-backdrop">
        <div className="modal-card wide">
          <div className="modal-head">
            <h2>
              {ed.usuarioId?'Editar':'Novo'} usuário
            </h2>

            <button
              onClick={()=>setEd(null)}
            >
              ×
            </button>
          </div>

          <div className="profile-editor">
            <Avatar
              name={ed.nome}
              src={
                ed.removerFoto
                  ?''
                  :(
                    ed.fotoPendente||
                    ed.fotoPreview
                  )
              }
              size="xl"
            />

            <div className="profile-editor-actions">
              <b>Foto do usuário</b>

              <span>
                A foto fica salva no usuário.
                Se houver funcionário vinculado,
                ela também é sincronizada.
              </span>

              <div>
                <label className="btn-secondary file-button">
                  <ImagePlus size={15}/>
                  Selecionar foto

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={selecionarFoto}
                  />
                </label>

                {(ed.fotoPendente||ed.fotoPreview)&&
                  <button
                    className="btn-secondary danger-soft"
                    type="button"
                    onClick={()=>
                      setEd(v=>({
                        ...v,
                        fotoPendente:'',
                        fotoPreview:'',
                        removerFoto:true
                      }))
                    }
                  >
                    <Trash2 size={15}/>
                    Remover
                  </button>
                }
              </div>
            </div>
          </div>

          <div className="form-grid">
            <label>
              Nome
              <input
                value={ed.nome??''}
                onChange={e=>
                  setEd({
                    ...ed,
                    nome:e.target.value
                  })
                }
              />
            </label>

            <label>
              E-mail
              <input
                value={ed.email??''}
                onChange={e=>
                  setEd({
                    ...ed,
                    email:e.target.value
                  })
                }
              />
            </label>

            <label>
              Login
              <input
                value={ed.login??''}
                onChange={e=>
                  setEd({
                    ...ed,
                    login:e.target.value
                  })
                }
              />
            </label>

            <label>
              Perfil
              <select
                value={ed.perfil||'GESTOR'}
                onChange={e=>
                  mudarPerfil(e.target.value)
                }
              >
                {(d.perfis||Object.keys(perfilPadrao))
                  .map(p=>
                    <option key={p}>
                      {p}
                    </option>
                  )
                }
              </select>
            </label>

            <label>
              Status
              <select
                value={ed.status||'ATIVO'}
                onChange={e=>
                  setEd({
                    ...ed,
                    status:e.target.value
                  })
                }
              >
                <option>ATIVO</option>
                <option>INATIVO</option>
              </select>
            </label>

            <label>
              Funcionário vinculado
              <select
                value={ed.idFuncionario||''}
                onChange={e=>{
                  const id=e.target.value

                  const f=
                    (d.funcionarios||[])
                      .find(item=>
                        String(
                          item.FUNCIONARIO_ID||
                          item.funcionario_id||
                          item.id
                        )===String(id)
                      )

                  setEd({
                    ...ed,
                    idFuncionario:id,
                    fotoPreview:
                      ed.fotoPendente
                        ?ed.fotoPreview
                        :getPhotoSource(f||{})
                  })
                }}
              >
                <option value="">
                  Sem vínculo
                </option>

                {(d.funcionarios||[])
                  .map(f=>
                    <option
                      key={
                        f.FUNCIONARIO_ID||
                        f.funcionario_id||
                        f.id
                      }
                      value={
                        f.FUNCIONARIO_ID||
                        f.funcionario_id||
                        f.id
                      }
                    >
                      {
                        f.NOME_COMPLETO||
                        f.nome_completo||
                        f.nome
                      }
                    </option>
                  )
                }
              </select>
            </label>

            <label>
              Cidade permitida para clientes
              <input
                placeholder="Ex.: Paulo Afonso"
                value={
                  ed.cidadeClientesPermitida||''
                }
                onChange={e=>
                  setEd({
                    ...ed,
                    cidadeClientesPermitida:
                      e.target.value
                  })
                }
              />
              <small>
                Deixe em branco para permitir
                clientes de todas as cidades.
              </small>
            </label>

            <label>
              UF permitida
              <input
                maxLength="2"
                placeholder="BA"
                value={
                  ed.ufClientesPermitida||''
                }
                onChange={e=>
                  setEd({
                    ...ed,
                    ufClientesPermitida:
                      e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z]/g,'')
                        .slice(0,2)
                  })
                }
              />
              <small>
                Ex.: BA. Em branco = qualquer UF.
              </small>
            </label>

            <label>
              {
                ed.usuarioId
                  ?'Nova senha temporária (opcional)'
                  :'Senha temporária'
              }

              <input
                type="password"
                value={ed.senhaTemporaria||''}
                onChange={e=>
                  setEd({
                    ...ed,
                    senhaTemporaria:e.target.value
                  })
                }
              />
            </label>
          </div>

          <h3>Permissões</h3>

          <div className="permission-grid">
            {perms
              .filter(p=>String(ed.perfil||'').toUpperCase()!=='COLABORADOR'||!permissoesFinanceirasOcultas.has(p))
              .map(p=>
              <label key={p}>
                <input
                  type="checkbox"
                  checked={ed.permissoes?.[p]===true}
                  onChange={e=>
                    setEd({
                      ...ed,
                      permissoes:{
                        ...(ed.permissoes||{}),
                        [p]:e.target.checked
                      }
                    })
                  }
                />

                {rotulosPermissoes[p]||p.replace('PODE_','').replaceAll('_',' ')}
              </label>
            )}
          </div>

          <div className="modal-actions">
            <button
              className="btn-secondary"
              onClick={()=>setEd(null)}
            >
              Cancelar
            </button>

            <button
              className="btn-primary"
              onClick={save}
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    }
  </>
}
