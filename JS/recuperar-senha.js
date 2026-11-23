const SUPABASE_URL = 'https://blpueqrzgqypkabjnvlu.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_b3ObyBNc_RiI5yoq8klo-Q_aSfOYVAg';

    const form = document.getElementById('resetForm');
    const submitBtn = document.getElementById('submitBtn');
    const statusMsg = document.getElementById('statusMsg');

    let supabaseClient = null;
    try{
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch(err){
      statusMsg.textContent = 'Não foi possível conectar ao Supabase. Recarregue a página.';
      statusMsg.classList.add('error');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if(!supabaseClient){
        statusMsg.textContent = 'Sem conexão com o Supabase.';
        statusMsg.classList.add('error');
        return;
      }

      const email = document.getElementById('email').value.trim();
      submitBtn.disabled = true;
      statusMsg.classList.remove('error');
      statusMsg.textContent = 'Enviando...';

      // Monta o link de volta para "nova-senha.html" usando o mesmo endereço
      // onde esta página está hospedada — funciona em qualquer domínio.
      // Força o envio do link correto hospedado no GitHub Pages
      const redirectTo = 'https://gabrielbasilioo.github.io/tcc-Telas/nova-senha.html';

      const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });

      submitBtn.disabled = false;

      if(error){
        statusMsg.textContent = error.message;
        statusMsg.classList.add('error');
        return;
      }

      statusMsg.textContent = 'Link enviado! Confira seu e-mail (e a caixa de spam) para continuar.';
    });