// ---- Elementos da tela (isso sempre funciona, não depende de internet) ----
    let mode = 'login'; // ou 'signup'

    const formTitle = document.getElementById('formTitle');
    const usernameField = document.getElementById('usernameField');
    const forgotWrap = document.getElementById('forgotWrap');
    const submitBtn = document.getElementById('submitBtn');
    const switchModeBtn = document.getElementById('switchModeBtn');
    const statusMsg = document.getElementById('statusMsg');
    const authForm = document.getElementById('authForm');
    const birthField = document.getElementById('birthField');
    const birthInput = document.getElementById('dataNascimento');

    // Impede selecionar uma data de nascimento posterior ao dia atual.
    function dataLocalHoje(){
      const hoje = new Date();
      const ano = hoje.getFullYear();
      const mes = String(hoje.getMonth() + 1).padStart(2, '0');
      const dia = String(hoje.getDate()).padStart(2, '0');
      return `${ano}-${mes}-${dia}`;
    }
    birthInput.max = dataLocalHoje();


    function setMode(newMode){
      mode = newMode;
      statusMsg.textContent = '';
      if(mode === 'signup'){
        formTitle.textContent = 'Cadastro';
        usernameField.style.display = 'block';
        birthField.style.display = 'block';
        birthInput.required = true;
        forgotWrap.style.visibility = 'hidden';
        submitBtn.textContent = 'Cadastrar';
        switchModeBtn.textContent = 'Já tem conta? Entrar';
      } else {
        formTitle.textContent = 'Login';
        usernameField.style.display = 'none';
        birthField.style.display = 'none';
        birthInput.required = false;
        forgotWrap.style.visibility = 'visible';
        submitBtn.textContent = 'Login';
        switchModeBtn.textContent = 'Não tem conta? Cadastre-se';
      }
    }

    switchModeBtn.addEventListener('click', () => {
      setMode(mode === 'login' ? 'signup' : 'login');
    });

    // ---- Conexão com o Supabase ----
    
    const SUPABASE_URL = 'https://blpueqrzgqypkabjnvlu.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_b3ObyBNc_RiI5yoq8klo-Q_aSfOYVAg';

    let supabaseClient = null;
    try{
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch(err){
      statusMsg.textContent = 'Não foi possível conectar ao Supabase. Verifique sua internet e recarregue a página.';
      statusMsg.classList.add('error');
    }

    

    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      statusMsg.classList.remove('error');

      if(!supabaseClient){
        statusMsg.textContent = 'Sem conexão com o Supabase. Recarregue a página com internet ativa.';
        statusMsg.classList.add('error');
        return;
      }

      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;

      // Validações específicas do cadastro antes de enviar ao Supabase.
      if(mode === 'signup'){
        const username = document.getElementById('username').value.trim();
        const dataNascimento = birthInput.value;

        if(!username){
          statusMsg.textContent = 'Informe um nome de usuário.';
          statusMsg.classList.add('error');
          return;
        }

        if(!dataNascimento){
          statusMsg.textContent = 'Informe sua data de nascimento.';
          statusMsg.classList.add('error');
          return;
        }

        // YYYY-MM-DD permite comparar as datas sem problemas de fuso horário.
        if(dataNascimento > dataLocalHoje()){
          statusMsg.textContent = 'A data de nascimento não pode ser posterior à data atual.';
          statusMsg.classList.add('error');
          birthInput.value = '';
          return;
        }
      }

      statusMsg.textContent = mode === 'signup' ? 'Criando conta...' : 'Entrando...';
      submitBtn.disabled = true;

      try {
        if(mode === 'signup'){
          const username = document.getElementById('username').value.trim();
          const dataNascimento = birthInput.value;

          const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
              data: {
                username,
                data_nascimento: dataNascimento
              }
            }
          });

          if(error){
            // O Auth do Supabase também mantém a unicidade do e-mail no banco.
            const msg = (error.message || '').toLowerCase();
            statusMsg.textContent = msg.includes('already registered') || msg.includes('already been registered')
              ? 'Esse e-mail já está cadastrado. Tente entrar ou use outro e-mail.'
              : error.message;
            statusMsg.classList.add('error');
          } else if(data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0){
            // Com confirmação de e-mail habilitada, o Supabase pode não retornar erro
            // para um endereço já cadastrado; identities vazio indica essa situação.
            statusMsg.textContent = 'Esse e-mail já está cadastrado. Tente entrar ou use outro e-mail.';
            statusMsg.classList.add('error');
          } else if(data.session){
          statusMsg.textContent = 'Conta criada! Você já está logado(a).';
          window.location.href = 'feed.html';
        } else {
          statusMsg.textContent = 'Não foi possível iniciar sua sessão. Verifique as configurações de autenticação.';
          statusMsg.classList.add('error');
        } 

        } else {
          const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

          if(error){
            statusMsg.textContent = error.message;
            statusMsg.classList.add('error');
          } else {
            statusMsg.textContent = 'Login realizado com sucesso!';
            window.location.href = 'feed.html';
          }
        }
      } catch(err) {
        console.error('Erro na autenticação:', err);
        statusMsg.textContent = 'Não foi possível concluir a operação. Verifique sua conexão e tente novamente.';
        statusMsg.classList.add('error');
      } finally {
        submitBtn.disabled = false;
      }
    });
