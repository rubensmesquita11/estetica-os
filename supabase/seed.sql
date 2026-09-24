-- Seed de demonstração: turma DEMO2026 com a matéria Cardiologia já processada.
-- Qualquer aluno que entrar com o código DEMO2026 vê material, resumo,
-- flashcards, questões e perfil do professor, sem nenhuma chamada de IA.

insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-000000000001', 'demo@preceptor.app', '{"full_name":"Turma Demo"}')
on conflict (id) do nothing;

update public.profiles set university = 'Faculdade Demo', semester = 5, onboarded = true, consent_at = now()
where id = '00000000-0000-4000-8000-000000000001';

insert into public.classes (id, name, university, invite_code, created_by)
values ('00000000-0000-4000-8000-0000000000c1', 'Turma Demo — 5º semestre', 'Faculdade Demo', 'DEMO2026',
        '00000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.class_members (class_id, user_id, role)
values ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000001', 'owner')
on conflict do nothing;

insert into public.subjects (id, owner_id, class_id, name, professor, exam_date)
values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-0000000000c1', 'Cardiologia', 'Prof. Demo',
        ((now() at time zone 'America/Sao_Paulo')::date + 14))
on conflict (id) do nothing;

-- ---------------------------------------------------------------- material (slides)
insert into public.documents (id, sha256, file_name, mime, kind, storage_path, page_count, status, progress, stage, processed_at)
values ('00000000-0000-4000-8000-0000000000d1', 'seed-ic-slides', 'Insuficiência Cardíaca.pdf', 'application/pdf',
        'slides', 'seed/ic.pdf', 6, 'ready', 100, 'pronto', now())
on conflict (id) do nothing;

insert into public.materials (id, document_id, subject_id, uploaded_by, class_id, title, kind)
values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000d1',
        '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-0000000000c1', 'Insuficiência Cardíaca', 'slides')
on conflict (id) do nothing;

insert into public.document_chunks (document_id, page, content) values
('00000000-0000-4000-8000-0000000000d1', 1, 'Insuficiência Cardíaca (IC). Definição: síndrome clínica em que o coração não consegue bombear sangue suficiente para as necessidades metabólicas dos tecidos, ou só consegue às custas de pressões de enchimento elevadas.'),
('00000000-0000-4000-8000-0000000000d1', 2, 'Classificação pela fração de ejeção (FEVE): IC com FE reduzida (ICFEr) quando FEVE ≤ 40%; IC com FE levemente reduzida entre 41% e 49%; IC com FE preservada (ICFEp) quando FEVE ≥ 50%. Principais causas de ICFEr: cardiopatia isquêmica, hipertensiva, chagásica e miocardiopatia dilatada.'),
('00000000-0000-4000-8000-0000000000d1', 3, 'Fisiopatologia: a queda do débito cardíaco ativa o sistema renina-angiotensina-aldosterona (SRAA) e o sistema nervoso simpático. No início compensam, mas a longo prazo causam retenção de sódio e água, vasoconstrição, remodelamento ventricular e fibrose. Os peptídeos natriuréticos (BNP e NT-proBNP) sobem com o estiramento do miocárdio.'),
('00000000-0000-4000-8000-0000000000d1', 4, 'Quadro clínico: dispneia aos esforços, ortopneia e dispneia paroxística noturna (congestão pulmonar); edema de membros inferiores, turgência jugular, hepatomegalia e refluxo hepatojugular (congestão sistêmica). Terceira bulha (B3) sugere disfunção sistólica. Critérios de Framingham: diagnóstico com 2 maiores ou 1 maior e 2 menores.'),
('00000000-0000-4000-8000-0000000000d1', 5, 'Classificação funcional NYHA: I sem limitação; II limitação leve, sintomas em atividades habituais; III limitação importante, sintomas em atividades menores que as habituais; IV sintomas em repouso. Estágios ACC/AHA de A (risco) a D (refratária).'),
('00000000-0000-4000-8000-0000000000d1', 6, 'Tratamento da ICFEr que reduz mortalidade (quatro pilares): IECA/BRA ou sacubitril-valsartana, betabloqueador (carvedilol, bisoprolol ou succinato de metoprolol), antagonista mineralocorticoide (espironolactona) e inibidor de SGLT2 (dapagliflozina ou empagliflozina). Diuréticos de alça aliviam a congestão, mas não reduzem mortalidade.')
on conflict (document_id, page) do nothing;

insert into public.summaries (document_id, content) values ('00000000-0000-4000-8000-0000000000d1', $json$
{"topics":[
 {"title":"Definição e classificação","conceito":"IC é uma síndrome em que o coração não supre a demanda metabólica dos tecidos, ou só supre com pressões de enchimento elevadas. É classificada pela FEVE: reduzida (≤ 40%), levemente reduzida (41–49%) e preservada (≥ 50%).","mecanismo":"Na ICFEr predomina a disfunção sistólica, com ventrículo dilatado que ejeta mal. Na ICFEp o problema é o relaxamento e o enchimento (disfunção diastólica).","clinica":"As causas mais comuns de ICFEr são a cardiopatia isquêmica, a hipertensiva, a chagásica e a miocardiopatia dilatada.","oQueCai":"Os pontos de corte da FEVE e a lista de causas, principalmente a chagásica, que é típica das provas brasileiras.","sources":[1,2]},
 {"title":"Fisiopatologia neuro-hormonal","conceito":"A queda do débito ativa o SRAA e o sistema simpático.","mecanismo":"No início essa ativação compensa, mas cronicamente causa retenção de sódio e água, vasoconstrição, remodelamento e fibrose. O estiramento do miocárdio libera BNP e NT-proBNP.","clinica":"O BNP elevado apoia o diagnóstico em quem tem dispneia. Os remédios que salvam vidas bloqueiam justamente esses sistemas.","oQueCai":"A relação entre o bloqueio do SRAA e do simpático e a redução de mortalidade.","sources":[3]},
 {"title":"Quadro clínico e diagnóstico","conceito":"Os sintomas se dividem em congestão pulmonar e congestão sistêmica.","mecanismo":"A pressão elevada no átrio esquerdo congestiona o pulmão; a pressão elevada no átrio direito congestiona o sistema venoso sistêmico.","clinica":"Congestão pulmonar: dispneia, ortopneia e DPN. Congestão sistêmica: edema, turgência jugular, hepatomegalia e refluxo hepatojugular. B3 sugere disfunção sistólica. Framingham: 2 critérios maiores, ou 1 maior e 2 menores.","oQueCai":"A regra de Framingham e a diferença entre os sinais de congestão direita e esquerda.","sources":[4]},
 {"title":"NYHA e estágios","conceito":"A NYHA classifica a limitação funcional de I a IV; os estágios ACC/AHA vão de A a D.","mecanismo":"A NYHA muda com o tratamento; o estágio ACC/AHA não regride.","clinica":"NYHA II: sintomas em atividades habituais. III: em atividades menores que as habituais. IV: em repouso.","oQueCai":"Diferenciar NYHA II de III num caso clínico.","sources":[5]},
 {"title":"Tratamento da ICFEr","conceito":"Quatro pilares reduzem mortalidade: IECA/BRA ou sacubitril-valsartana, betabloqueador, espironolactona e iSGLT2.","mecanismo":"Os quatro bloqueiam a ativação neuro-hormonal e o remodelamento. O diurético de alça só tira volume.","clinica":"Os betabloqueadores com benefício comprovado são carvedilol, bisoprolol e succinato de metoprolol.","oQueCai":"A pegadinha clássica: furosemida melhora sintomas, mas NÃO reduz mortalidade.","sources":[6]}
]}
$json$) on conflict (document_id) do nothing;

-- idempotente: recria cards e questões da demo
delete from public.flashcards where document_id = '00000000-0000-4000-8000-0000000000d1';
insert into public.flashcards (document_id, front, back, topic, source_page, source_ref) values
('00000000-0000-4000-8000-0000000000d1', 'Qual o ponto de corte de FEVE para ICFEr?', 'FEVE ≤ 40%', 'Classificação', 2, '[Insuficiência Cardíaca, slide 2]'),
('00000000-0000-4000-8000-0000000000d1', 'A partir de qual FEVE a IC é considerada preservada?', 'FEVE ≥ 50%', 'Classificação', 2, '[Insuficiência Cardíaca, slide 2]'),
('00000000-0000-4000-8000-0000000000d1', 'Cite uma causa de ICFEr típica do Brasil.', 'Cardiopatia chagásica', 'Etiologia', 2, '[Insuficiência Cardíaca, slide 2]'),
('00000000-0000-4000-8000-0000000000d1', 'Quais os dois sistemas neuro-hormonais ativados na IC?', 'SRAA e sistema nervoso simpático', 'Fisiopatologia', 3, '[Insuficiência Cardíaca, slide 3]'),
('00000000-0000-4000-8000-0000000000d1', 'Qual marcador sobe com o estiramento do miocárdio?', 'BNP / NT-proBNP', 'Fisiopatologia', 3, '[Insuficiência Cardíaca, slide 3]'),
('00000000-0000-4000-8000-0000000000d1', 'Ortopneia indica congestão de qual circulação?', 'Pulmonar (lado esquerdo)', 'Clínica', 4, '[Insuficiência Cardíaca, slide 4]'),
('00000000-0000-4000-8000-0000000000d1', 'Regra de Framingham para diagnosticar IC?', '2 critérios maiores, ou 1 maior + 2 menores', 'Clínica', 4, '[Insuficiência Cardíaca, slide 4]'),
('00000000-0000-4000-8000-0000000000d1', 'NYHA III significa o quê?', 'Sintomas em atividades menores que as habituais', 'NYHA', 5, '[Insuficiência Cardíaca, slide 5]'),
('00000000-0000-4000-8000-0000000000d1', 'Quais os 4 pilares que reduzem mortalidade na ICFEr?', 'IECA/BRA/sacubitril-valsartana, betabloqueador, espironolactona e iSGLT2', 'Tratamento', 6, '[Insuficiência Cardíaca, slide 6]'),
('00000000-0000-4000-8000-0000000000d1', 'Furosemida reduz mortalidade na IC?', 'Não. Só alivia a congestão.', 'Tratamento', 6, '[Insuficiência Cardíaca, slide 6]');

delete from public.questions where document_id in ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d2');
insert into public.questions (document_id, origin, format, stem, options, answer, explanation, topic, difficulty, cobranca, source_ref) values
('00000000-0000-4000-8000-0000000000d1', 'generated', 'mcq',
 'Paciente com ICFEr, FEVE 30%, NYHA II, já em uso de enalapril e carvedilol. Qual droga, entre as abaixo, NÃO reduz mortalidade?',
 '[{"label":"A","text":"Espironolactona","explanation":"Antagonista mineralocorticoide: é um dos pilares e reduz mortalidade."},
   {"label":"B","text":"Dapagliflozina","explanation":"iSGLT2: é um dos pilares e reduz mortalidade e internação."},
   {"label":"C","text":"Furosemida","explanation":"Correta. O diurético de alça alivia a congestão, mas não reduz mortalidade."},
   {"label":"D","text":"Sacubitril-valsartana","explanation":"Substitui o IECA e reduz mortalidade ainda mais que ele."},
   {"label":"E","text":"Bisoprolol","explanation":"Betabloqueador com benefício comprovado de mortalidade."}]',
 'C', 'Os quatro pilares bloqueiam a ativação neuro-hormonal; a furosemida só retira volume.', 'Tratamento', 'media', 'pegadinha', '[Insuficiência Cardíaca, slide 6]'),
('00000000-0000-4000-8000-0000000000d1', 'generated', 'mcq',
 'Qual das alternativas define IC com fração de ejeção preservada?',
 '[{"label":"A","text":"FEVE ≤ 40%","explanation":"Esse é o corte da ICFEr."},
   {"label":"B","text":"FEVE entre 41% e 49%","explanation":"Essa é a IC com FE levemente reduzida."},
   {"label":"C","text":"FEVE ≥ 50%","explanation":"Correta: é a definição de ICFEp."},
   {"label":"D","text":"FEVE ≥ 35%","explanation":"Não é ponto de corte de classificação da IC."},
   {"label":"E","text":"FEVE ≥ 70%","explanation":"Valor normal alto, não é critério."}]',
 'C', 'Os cortes são ≤ 40% (reduzida), 41–49% (levemente reduzida) e ≥ 50% (preservada).', 'Classificação', 'facil', 'decoreba', '[Insuficiência Cardíaca, slide 2]'),
('00000000-0000-4000-8000-0000000000d1', 'generated', 'mcq',
 'Mulher de 62 anos relata falta de ar ao se vestir e tomar banho, sem sintomas em repouso. Qual a classe NYHA?',
 '[{"label":"A","text":"I","explanation":"Classe I não tem limitação."},
   {"label":"B","text":"II","explanation":"Classe II tem sintomas em atividades habituais, como subir escadas, não em atividades mínimas."},
   {"label":"C","text":"III","explanation":"Correta: sintomas em atividades menores que as habituais, como se vestir."},
   {"label":"D","text":"IV","explanation":"Classe IV tem sintomas em repouso."},
   {"label":"E","text":"Estágio D","explanation":"É estágio ACC/AHA, não classe NYHA."}]',
 'C', 'Se vestir e tomar banho são atividades menores que as habituais, então é NYHA III.', 'NYHA', 'media', 'caso_clinico', '[Insuficiência Cardíaca, slide 5]'),
('00000000-0000-4000-8000-0000000000d1', 'generated', 'short',
 'Explique por que o bloqueio do SRAA reduz a mortalidade na IC com fração de ejeção reduzida.',
 null,
 'A ativação crônica do SRAA causa retenção de sódio e água, vasoconstrição, remodelamento e fibrose. Bloqueá-la interrompe esse ciclo, reduz o remodelamento ventricular e, assim, a mortalidade.',
 'A resposta deve ligar a ativação neuro-hormonal crônica ao remodelamento e à fibrose.', 'Fisiopatologia', 'media', 'raciocinio', '[Insuficiência Cardíaca, slide 3]'),
('00000000-0000-4000-8000-0000000000d1', 'generated', 'case',
 'Homem de 58 anos, chagásico, com dispneia paroxística noturna, turgência jugular, edema de membros inferiores e B3. Quais achados indicam congestão pulmonar e quais indicam congestão sistêmica?',
 null,
 'Congestão pulmonar: dispneia paroxística noturna. Congestão sistêmica: turgência jugular e edema de membros inferiores. B3 sugere disfunção sistólica.',
 'A DPN vem da pressão elevada no átrio esquerdo; a turgência jugular e o edema vêm da pressão elevada no átrio direito.', 'Clínica', 'media', 'caso_clinico', '[Insuficiência Cardíaca, slide 4]');

-- ---------------------------------------------------------------- prova antiga + perfil do professor
insert into public.documents (id, sha256, file_name, mime, kind, storage_path, page_count, status, progress, stage, processed_at)
values ('00000000-0000-4000-8000-0000000000d2', 'seed-prova-2025', 'Prova Cardio 2025.pdf', 'application/pdf',
        'past_exam', 'seed/prova.pdf', 2, 'ready', 100, 'pronto', now())
on conflict (id) do nothing;

insert into public.materials (id, document_id, subject_id, uploaded_by, class_id, title, kind)
values ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000d2',
        '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-0000000000c1', 'Prova Cardio 2025', 'past_exam')
on conflict (id) do nothing;

insert into public.questions (document_id, subject_id, origin, format, stem, options, answer, explanation, topic, difficulty, cobranca) values
('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000a1', 'past_exam', 'mcq', 'Droga que não altera mortalidade na ICFEr:', '[{"label":"A","text":"Carvedilol"},{"label":"B","text":"Furosemida"},{"label":"C","text":"Espironolactona"},{"label":"D","text":"Enalapril"},{"label":"E","text":"Empagliflozina"}]', 'B', 'Questão de prova antiga.', 'Tratamento', 'media', 'pegadinha'),
('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000a1', 'past_exam', 'case', 'Caso clínico de paciente chagásico com congestão. Classifique a NYHA e proponha o tratamento.', null, '', 'Questão de prova antiga.', 'Tratamento', 'dificil', 'caso_clinico'),
('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000a1', 'past_exam', 'mcq', 'Classe NYHA de paciente com dispneia ao tomar banho:', null, 'C', 'Questão de prova antiga.', 'NYHA', 'media', 'caso_clinico'),
('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000a1', 'past_exam', 'short', 'Cite os critérios maiores de Framingham.', null, '', 'Questão de prova antiga.', 'Clínica', 'media', 'decoreba');

insert into public.professor_profiles (subject_id, profile, exam_count, question_count) values
('00000000-0000-4000-8000-0000000000a1', $json$
{"topics":[{"key":"Tratamento","pct":50},{"key":"NYHA","pct":25},{"key":"Clínica","pct":25}],
 "formats":[{"key":"mcq","pct":50},{"key":"case","pct":25},{"key":"short","pct":25}],
 "cobrancas":[{"key":"caso_clinico","pct":50},{"key":"pegadinha","pct":25},{"key":"decoreba","pct":25}],
 "difficulties":[{"key":"media","pct":75},{"key":"dificil","pct":25}],
 "topTopics":["Tratamento","NYHA","Clínica"],
 "insights":{"resumo":"Professor clínico: metade da prova é tratamento, quase sempre dentro de um caso.","padroes":["Casos com paciente chagásico","Pede para classificar a NYHA antes de tratar"],"pegadinhas":["Diurético apresentado como droga que reduz mortalidade"],"dicas":["Decore os 4 pilares e o que NÃO reduz mortalidade","Treine NYHA II vs III com atividades do dia a dia"]}}
$json$, 1, 4)
on conflict (subject_id) do nothing;
