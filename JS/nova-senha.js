const SUPABASE_URL = 'https://blpueqrzgqypkabjnvlu.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_b3ObyBNc_RiI5yoq8klo-Q_aSfOYVAg';

    const formArea = document.getElementById('formArea');
    const invalidLinkMsg = document.getElementById('invalidLinkMsg');
    const form = document.getElementById('newPasswordForm');
    const submitBtn = document.getElementById('submitBtn');
    const statusMsg = document.getElementById('statusMsg');

    let supabaseClient = null;

    try{
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      verificarLink();
    } catch(err){
      mostrarLinkInvalido();
    }

    async function verificarLink(){
      // O Supabase lê automaticamente o token de recuperação que vem na URL
      //  e cria uma sessão temporária.
      const { data } = await supabaseClient.auth.getSession();

      if(!data.session){
        mostrarLinkInvalido();
      }
    }

    function mostrarLinkInvalido(){
      formArea.style.display = 'none';
      invalidLinkMsg.style.display = 'block';
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const novaSenha = document.getElementById('newPassword').value;
      const confirmar = document.getElementById('confirmPassword').value;

      statusMsg.classList.remove('error');

      if(novaSenha !== confirmar){
        statusMsg.textContent = 'As senhas não coincidem.';
        statusMsg.classList.add('error');
        return;
      }
      if(novaSenha.length < 6){
      statusMsg.textContent = 'A senha deve ter pelo menos 6 caracteres.';
      statusMsg.classList.add('error');
      return;
    }
      submitBtn.disabled = true;
      statusMsg.textContent = 'Salvando...';

      const { error } = await supabaseClient.auth.updateUser({ password: novaSenha });

      if(error){
        submitBtn.disabled = false;
        statusMsg.textContent = error.message;
        statusMsg.classList.add('error');
        return;
      }

      statusMsg.textContent = 'Senha redefinida! Levando você para o login...';

      // Desloga da sessão temporária de redefinição, para a pessoa
      // entrar de novo já usando a senha nova, do zero.
      await supabaseClient.auth.signOut();

      setTimeout(() => { window.location.href = 'index.html'; }, 1800);
    });