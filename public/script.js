document.addEventListener('DOMContentLoaded', function() {
    // --- CÓDIGO EXISTENTE (MENU, HERO SLIDER, SMOOTH SCROLL) ---
    // (Todo o seu código JS existente para menu, hero section, etc. permanece aqui no topo)

    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
            const isExpanded = navLinks.classList.contains('active');
            menuToggle.setAttribute('aria-expanded', isExpanded);
            if (isExpanded) {
                menuToggle.innerHTML = '&times;';
            } else {
                menuToggle.innerHTML = '&#9776;';
            }
        });
    }

    const allNavLinks = document.querySelectorAll('.nav-links a');
    allNavLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (navLinks.classList.contains('active')) {
                navLinks.classList.remove('active');
                menuToggle.setAttribute('aria-expanded', 'false');
                menuToggle.innerHTML = '&#9776;';
            }
        });
    });

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                const headerOffset = document.querySelector('.main-header') ? document.querySelector('.main-header').offsetHeight : 0;
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    const textGroups = [
        document.getElementById('text-group-1'),
        document.getElementById('text-group-2')
    ];
    const imageGroups = [
        document.getElementById('image-group-1'),
        document.getElementById('image-group-2')
    ];

    let currentGroupIndex = 0;
    const cycleDuration = 8000; // duração total de cada ciclo de 3 imagens

    function switchGroups() {
        if (textGroups[currentGroupIndex]) {
            textGroups[currentGroupIndex].classList.remove('active-text-group');
            textGroups[currentGroupIndex].style.display = 'none';
        }
        if (imageGroups[currentGroupIndex]) {
            imageGroups[currentGroupIndex].classList.remove('play-animations'); 
            imageGroups[currentGroupIndex].style.display = 'none';
        }

        currentGroupIndex = (currentGroupIndex + 1) % textGroups.length; 

        if (textGroups[currentGroupIndex]) {
            textGroups[currentGroupIndex].style.display = 'block'; 
            void textGroups[currentGroupIndex].offsetWidth;
            textGroups[currentGroupIndex].classList.add('active-text-group');
        }

        if (imageGroups[currentGroupIndex]) {
            imageGroups[currentGroupIndex].style.display = 'block'; 
            imageGroups[currentGroupIndex].classList.add('play-animations');
        }
    }

    if (textGroups.length > 0 && textGroups[0] && imageGroups.length > 0 && imageGroups[0]) {
        textGroups[0].style.display = 'block';
        textGroups[0].classList.add('active-text-group');
        imageGroups[0].style.display = 'block';
        imageGroups[0].classList.add('play-animations');

        if (textGroups.length > 1 || imageGroups.length > 1) {
          setInterval(switchGroups, cycleDuration);
        }
    } else {
        console.error("Elementos iniciais do hero (text-group-1 ou image-group-1) não encontrados ou listas vazias.");
    }


    // --- NOVA LÓGICA PARA SELETORES DE ESTADO/CIDADE E ESCRITÓRIOS ---
    const estadoSelect = document.getElementById('estado-select');
    const cidadeSelect = document.getElementById('cidade-select');
    const officeResultsWrapper = document.getElementById('office-results-wrapper');
    
    //###################################################################################
    //################################# CIDADES #########################################
    //###################################################################################

    // Atualize a lista de cidades por estado para incluir todas as cidades novas
    const cidadesPorEstado = {
        RN: ['Natal', 'Parnamirim', 'Assu', 'Cearamirim', 'Extremoz'],
        PB: ['João Pessoa', 'Santa Rita', 'Guarabira', 'Campina Grande'],
        PE: ['Recife', 'Olinda', 'Caruaru', 'Cabo de Santo Agostinho', 'Garanhuns'],
        AL: ['Maceió']
    };

    // Atualize também o array offices para incluir todas as cidades novas (para exibição inicial e busca por estado/cidade)
    const offices = [
        // RN
        { estado: "RN", cidade: "Natal", endereco: "Rua Apodi, 365, Tirol, Natal/RN (MATRIZ)", telefone: "84 3206.2067", email: "contato@egfadvocacia.adv.br" },
        { estado: "RN", cidade: "Natal", endereco: "Av. Lima e Silva, 1590, Lagoa Nova, Natal/RN", telefone: "84 3206.2067", email: "contato@egfadvocacia.adv.br" },
        { estado: "RN", cidade: "Natal", endereco: "Av. Coronel Estevam, 3571, Nazaré, Natal/RN", telefone: "84 99949.2219", email: "contato@egfadvocacia.adv.br" },        
        { estado: "RN", cidade: "Parnamirim", endereco: "Rua Dr. Carlos Matheus, 487, Centro. Parnamirim/RN", telefone: "84 99490.4066", email: "contato@egfadvocacia.adv.br" },
        { estado: "RN", cidade: "Assu", endereco: "Av. Senador João Severiano da Câmara, n. 1088, Sala 02, Dom Elizeu, Assu/RN", telefone: "84 3331.5768", email: "contato@egfadvocacia.adv.br" },
        { estado: "RN", cidade: "Cearamirim", endereco: "Rua Belildes Dantas, 326 Centro, Ceará-Mirim/RN", telefone: "84 98815.1303 | 99494.1861 | 99949.2219", email: "contato@egfadvocacia.adv.br" },
        { estado: "RN", cidade: "Extremoz", endereco: "Rua Pinheira, 175, Shopping Extremoz, loja 37, Centro.", telefone: "84 99949.2219", email: "contato@egfadvocacia.adv.br" },
        
        // PB
        { estado: "PB", cidade: "João Pessoa", endereco: "Av. Dom Pedro I 120, Sala 111, Centro - João Pessoa/PB", telefone: "83 98799.0824", email: "contato@egfadvocacia.adv.br" },
        { estado: "PB", cidade: "João Pessoa", endereco: "Av. Walfredo Macedo Brandão, 1187, Jardim Cidade Universitária, João Pessoa/PB", telefone: "83 2177.9562 | 98799.0824", email: "contato@egfadvocacia.adv.br" },        
        { estado: "PB", cidade: "João Pessoa", endereco: "Parque Solon de Lucena, 530, Loja 04, Centro, Edifício Lagoa Center - João Pessoa/PB", telefone: "83 2177.9562 | 98799.0824", email: "contato@egfadvocacia.adv.br" },
        { estado: "PB", cidade: "Santa Rita", endereco: "R. Horácio Furtado 195, Centro - Santa Rita/PB - 58300-380", telefone: "83 98799.0824", email: "contato@egfadvocacia.adv.br" },
        { estado: "PB", cidade: "Guarabira", endereco: "Rua Eugênio Maia, 836, Bairro Novo. Guarabira/PB", telefone: "83 98799.0824", email: "contato@egfadvocacia.adv.br" },        
        { estado: "PB", cidade: "Campina Grande", endereco: "Travessa Dinamerica Alves Correia 181 A, Santa Rosa - Campina Grande/PB, CEP: 58416-680. Ponto de referência: em frente ao INSS do Dinâmica", telefone: "", email: "contato@egfadvocacia.adv.br" },
        
        // PE
        { estado: "PE", cidade: "Recife", endereco: "Rua corredor do bispo, n. 83, Boa Vista - Recife/PE", telefone: "81 3788.1101 | 98808.5496", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Recife", endereco: "Rua dos Palmares, 193, Loja 01, Santo Amaro - Recife/PE", telefone: "81 99313.0291", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Recife", endereco: "Rua Barão de Souza Leão, 831, Sala 06A, Galeria Brasil, Boa Viagem - Recife/PE", telefone: "81 3788.1004 | 98808.5496", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Recife", endereco: "Estrada do Arraial, 3480-A, Casa Amarela - Recife/PE", telefone: "81 3037.5710 | 98808.5496", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Olinda", endereco: "Rua Desembargador Tomaz Antonio Guimarães, n.21, Sala 04, Casa caiada - Olinda/PE", telefone: "81 99150.2118", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Caruaru", endereco: "Avenida Rui barbosa, 81, mauricio de Nassau, Caruaru-PE, CEP: 55012-080", telefone: "81 99410.7235", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Cabo de Santo Agostinho", endereco: "Travessa Antônio Souza Leão, 22, Loja 01, Centro - Cabo de Santo Agostinho/PE", telefone: "81 99326.8391", email: "contato@egfadvocacia.adv.br" },
        { estado: "PE", cidade: "Garanhuns", endereco: "Praça Dom Moura, 184, Loja 05, Centro - Garanhuns/PE", telefone: "87 99168.1111", email: "contato@egfadvocacia.adv.br" },

        // AL
        { estado: "AL", cidade: "Maceió", endereco: "Av. Alm. Álvaro Calheiros, 1077, Sala 03, Jatiuca - Maceió/AL", telefone: "82 99122.4423", email: "contato@egfadvocacia.adv.br" },
        { estado: "AL", cidade: "Maceió", endereco: "Rua Ana Emília de Alencar 115. Santo Amaro - Maceió/AL", telefone: "82 99122.4423", email: "contato@egfadvocacia.adv.br" },
        { estado: "AL", cidade: "Maceió", endereco: "Tv. Dona Constança, 35 B -  Bairro: Poço, Maceió - AL, CEP: 57025-357", telefone: "82 99178.8530", email: "contato@egfadvocacia.adv.br" },
    ];

    if (estadoSelect) {
        estadoSelect.addEventListener('change', function() {
            const estadoSelecionado = this.value;
            // Limpa o seletor de cidades e os resultados
            cidadeSelect.innerHTML = '<option value="">Selecione uma Cidade</option>';
            cidadeSelect.disabled = true;
            officeResultsWrapper.innerHTML = '<p class="no-office-selected">Por favor, selecione um estado e uma cidade para ver os escritórios.</p>';

            if (estadoSelecionado && cidadesPorEstado[estadoSelecionado]) {
                cidadesPorEstado[estadoSelecionado].forEach(cidade => {
                    const option = document.createElement('option');
                    option.value = cidade;
                    option.textContent = cidade;
                    cidadeSelect.appendChild(option);
                });
                cidadeSelect.disabled = false;
            }
        });
    }

    if (cidadeSelect) {
        cidadeSelect.addEventListener('change', function() {
            const estado = estadoSelect.value;
            const cidade = this.value;
            officeResultsWrapper.innerHTML = ''; // Limpa resultados anteriores

            if (estado && cidade && escritoriosData[estado] && escritoriosData[estado][cidade]) {
                const escritorios = escritoriosData[estado][cidade];
                if (escritorios.length > 0) {
                    escritorios.forEach(esc => {
                        const officeDiv = document.createElement('div');
                        officeDiv.classList.add('office-card');
                        officeDiv.innerHTML = `
                            <h3>${esc.nome}</h3>
                            <p><strong>Endereço:</strong> ${esc.endereco}</p>
                            <p><strong>Telefone:</strong> ${esc.telefone}</p>
                            <p><strong>Email:</strong> <a href="mailto:${esc.email}">${esc.email}</a></p>
                            ${esc.mapLink ? `<a href="${esc.mapLink}" target="_blank" class="office-map-link">Ver no Mapa</a>` : ''}
                        `;
                        officeResultsWrapper.appendChild(officeDiv);
                    });
                } else {
                    officeResultsWrapper.innerHTML = '<p class="no-offices-found">Nenhum escritório encontrado para esta cidade.</p>';
                }
            } else if (estado && cidade) {
                // Se a cidade foi selecionada mas não há dados (improvável se bem populado)
                officeResultsWrapper.innerHTML = '<p class="no-offices-found">Nenhum escritório encontrado para esta cidade.</p>';
            } else if (!cidade) {
                 officeResultsWrapper.innerHTML = '<p class="no-office-selected">Por favor, selecione uma cidade para ver os escritórios.</p>';
            }
        });
    }

    // Add interactivity to the map
    const brazilMap = document.getElementById('brazil-map');
    if (brazilMap) {
        brazilMap.addEventListener('click', function (e) {
            const stateElement = e.target.closest('.state');
            if (stateElement) {
                const stateId = stateElement.dataset.state;
                const estadoSelect = document.getElementById('estado-select');
                if (estadoSelect) {
                    estadoSelect.value = stateId;
                    estadoSelect.dispatchEvent(new Event('change'));
                }
            }
        });
    }

    const officeResults = document.getElementById('office-results-wrapper');
    const mapStates = document.querySelectorAll('.map-state');

    // Mapeamento cidade -> imagem (ajuste os nomes e caminhos conforme suas imagens)
    const cityImages = {
        "Natal": "img/cidades/map_cidade1.1.png",
        "Parnamirim": "img/cidades/map_cidade1.2.png",
        "Mossoró": "img/cidades/map_cidade1.3.png",
        "Assu": "img/cidades/map_cidade1.4.png",
        "Cearamirim": "img/cidades/map_cidade1.5.png",
        "Extremoz": "img/cidades/map_cidade1.6.png",
        "João Pessoa": "img/cidades/map_cidade2.1.png",
        "Santa Rita": "img/cidades/map_cidade2.2.png",
        "Guarabira": "img/cidades/map_cidade2.3.png",
        "Campina Grande": "img/cidades/map_cidade2.4.png",
        "Recife": "img/cidades/map_cidade3.1.png",
        "Olinda": "img/cidades/map_cidade3.2.png",
        "Caruaru": "img/cidades/map_cidade3.3.png",
        "Cabo de Santo Agostinho": "img/cidades/map_cidade3.4.png",
        "Garanhuns": "img/cidades/map_cidade3.5.png",
        "Maceió": "img/cidades/map_cidade4.1.png"
    };

    function renderOffices(filteredOffices) {
        // Remove classes de grid
        officeResults.classList.remove('one-result', 'multiple-results');
        officeResults.classList.add('one-result');
        if (!filteredOffices.length) {
            officeResults.innerHTML = '<p class="no-office-selected">Nenhum escritório encontrado para o filtro selecionado.</p>';
            return;
        }
        officeResults.innerHTML = filteredOffices.map(ofc => {
            // Imagem da cidade (substitui o título)
            const cityImgSrc = cityImages[ofc.cidade] || "img/cidades/cidade-default.jpg";
            // Gera o link do Google Maps (se não existir)
            let mapLink = ofc.mapLink;
            if (!mapLink) {
                mapLink = `https://www.google.com/maps?q=${encodeURIComponent(ofc.endereco)}`;
            }
            // Gera o embed do Google Maps
            const mapEmbed = `<iframe src="https://www.google.com/maps?q=${encodeURIComponent(ofc.endereco)}&output=embed" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
            return `
            <div class="office-result-card">
                <div class="office-result-info">
                    <img class="office-city-image" src="${cityImgSrc}" alt="${ofc.cidade}" width="797" height="205" loading="lazy">
                    <div class="office-info-content">
                        <p><i class="fas fa-map-marker-alt"></i> ${ofc.endereco}</p>
                        <p><i class="fas fa-phone"></i> <a href="tel:${ofc.telefone.replace(/[^0-9]/g, '')}">${ofc.telefone}</a></p>
                        <p><i class="fas fa-envelope"></i> <a href="mailto:${ofc.email}">${ofc.email}</a></p>
                        <a href="${mapLink}" target="_blank" class="office-map-link"><i class="fas fa-location-arrow"></i> Ver no Mapa</a>
                    </div>
                </div>
                <div class="office-result-map">
                    ${mapEmbed}
                </div>
            </div>
            `;
        }).join('');
    }

    function renderOfficeResults(officeList) {
        const wrapper = document.getElementById('office-results-wrapper');
        wrapper.innerHTML = '';

        if (!officeList || officeList.length === 0) {
            wrapper.innerHTML = '<p class="no-offices-found">Nenhum escritório encontrado para o filtro selecionado.</p>';
            return;
        }

        // Agrupar por cidade
        const officesByCity = {};
        officeList.forEach(office => {
            if (!officesByCity[office.cidade]) {
                officesByCity[office.cidade] = [];
            }
            officesByCity[office.cidade].push(office);
        });

        Object.keys(officesByCity).forEach(cidade => {
            // Bloco da imagem da cidade
            const cityBlock = document.createElement('div');
            cityBlock.className = 'city-image-block';

            // Ajuste o caminho da imagem conforme sua estrutura de arquivos
            const img = document.createElement('img');
            img.src = `img/cidades/${cidade.toLowerCase().replace(/\s/g, '')}.jpg`;
            img.alt = `Imagem de ${cidade}`;
            cityBlock.appendChild(img);

            const cityTitle = document.createElement('div');
            cityTitle.className = 'city-name-title';
            cityTitle.textContent = cidade;
            cityBlock.appendChild(cityTitle);

            wrapper.appendChild(cityBlock);

            // Cards dos escritórios da cidade
            officesByCity[cidade].forEach(office => {
                const card = document.createElement('div');
                card.className = 'office-result-card';

                // Coluna info
                const info = document.createElement('div');
                info.className = 'office-result-info';

                // Nome da cidade (inline)
                const cityName = document.createElement('div');
                cityName.className = 'city-name-inline';
                cityName.textContent = cidade;
                info.appendChild(cityName);

                // ...adicione aqui os outros campos do escritório (nome, endereço, etc)...
                // Exemplo:
                // const nome = document.createElement('h5');
                // nome.textContent = office.nome;
                // info.appendChild(nome);
                // ...etc...

                card.appendChild(info);

                // Coluna mapa
                const map = document.createElement('div');
                map.className = 'office-result-map';
                // ...adicione aqui o iframe ou mapa do escritório...
                card.appendChild(map);

                wrapper.appendChild(card);
            });
        });
    }

    function updateCidades(estado) {
        const cidades = offices.filter(ofc => ofc.estado === estado)
            .map(ofc => ofc.cidade)
            .filter((v, i, a) => a.indexOf(v) === i); // unique
        cidadeSelect.innerHTML = '<option value="">Selecione uma Cidade</option>' +
            cidades.map(cidade => `<option value="${cidade}">${cidade}</option>`).join('');
        cidadeSelect.disabled = !cidades.length;
    }

    if (estadoSelect) {
        estadoSelect.addEventListener('change', function() {
            const estado = this.value;
            if (estado) {
                updateCidades(estado);
                const filtered = offices.filter(ofc => ofc.estado === estado);
                renderOffices(filtered);
            } else {
                cidadeSelect.innerHTML = '<option value="">Selecione uma Cidade</option>';
                cidadeSelect.disabled = true;
                officeResults.innerHTML = '<p class="no-office-selected">Por favor, selecione um estado ou clique no mapa para ver os escritórios.</p>';
            }
        });
    }

    if (cidadeSelect) {
        cidadeSelect.addEventListener('change', function() {
            const estado = estadoSelect.value;
            const cidade = this.value;
            if (estado && cidade) {
                const filtered = offices.filter(ofc => ofc.estado === estado && ofc.cidade === cidade);
                renderOffices(filtered);
            } else if (estado) {
                const filtered = offices.filter(ofc => ofc.estado === estado);
                renderOffices(filtered);
            }
        });
    }

    // Clique no mapa dos estados
    mapStates.forEach(img => {
        img.addEventListener('click', function() {
            const estado = this.dataset.estado;
            estadoSelect.value = estado;
            updateCidades(estado);
            cidadeSelect.value = "";
            renderOffices(offices.filter(ofc => ofc.estado === estado));
            cidadeSelect.scrollIntoView({behavior: "smooth", block: "center"});
        });

        // Hover para trocar imagem (fallback para navegadores que não suportam :hover em touch)
        const originalSrc = img.src;
        const estado = img.dataset.estado;
        img.addEventListener('mouseenter', function() {
            img.src = `img/mapaBrasil${estado}-hover.png`;
        });
        img.addEventListener('mouseleave', function() {
            img.src = originalSrc;
        });
        // Para mobile: troca ao tocar
        img.addEventListener('touchstart', function() {
            img.src = `img/mapaBrasil${estado}-hover.png`;
        });
        img.addEventListener('touchend', function() {
            img.src = originalSrc;
        });
    });

    // Inicialização
    if (officeResults) {
        officeResults.innerHTML = '<p class="no-office-selected">Por favor, selecione um estado ou clique no mapa para ver os escritórios.</p>';
    }

    // --- LÓGICA PARA O ANO ATUAL NO COPYRIGHT ---
    const currentYearSpan = document.getElementById('currentYear');
    if (currentYearSpan) {
        currentYearSpan.textContent = new Date().getFullYear();
    }

    // --- LÓGICA PARA O BOTÃO DE MODO ESCURO ---
    const darkModeToggle = document.getElementById('darkModeToggle');
    const body = document.body;
    const moonIcon = darkModeToggle ? darkModeToggle.querySelector('.fa-moon') : null;
    const sunIcon = darkModeToggle ? darkModeToggle.querySelector('.fa-sun') : null;

    // Verifica se já existe uma preferência salva no localStorage
    const currentMode = localStorage.getItem('darkMode');
    if (currentMode === 'enabled') {
        enableDarkMode();
    }

    function enableDarkMode() {
        body.classList.add('dark-mode');
        if (moonIcon) moonIcon.style.display = 'none';
        if (sunIcon) sunIcon.style.display = 'inline-block'; // Ou 'block'
        localStorage.setItem('darkMode', 'enabled');
    }

    function disableDarkMode() {
        body.classList.remove('dark-mode');
        if (sunIcon) sunIcon.style.display = 'none';
        if (moonIcon) moonIcon.style.display = 'inline-block'; // Ou 'block'
        localStorage.setItem('darkMode', 'disabled');
    }

    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            if (body.classList.contains('dark-mode')) {
                disableDarkMode();
            } else {
                enableDarkMode();
            }
        });
    } else {
        console.error("Botão de modo escuro (darkModeToggle) não encontrado.");
    }

    // Botão "Ver todos os escritórios" - envia filtros via query string
    const verTodosBtn = document.getElementById('ver-todos-escritorios-btn');
    if (verTodosBtn) {
        verTodosBtn.addEventListener('click', function(e) {
            // Só faz o comportamento customizado se estiver na página com os selects
            const estadoSelect = document.getElementById('estado-select');
            const cidadeSelect = document.getElementById('cidade-select');
            if (estadoSelect && cidadeSelect) {
                const estado = estadoSelect.value;
                const cidade = cidadeSelect.value;
                let url = 'escritorios.html';
                if (estado) {
                    url += '?estado=' + encodeURIComponent(estado);
                    if (cidade) {
                        url += '&cidade=' + encodeURIComponent(cidade);
                    }
                }
                this.setAttribute('href', url);
                // Não previne o default, deixa o link seguir normalmente
            }
        });
    }

    // --- Lógica para aplicar filtros via query string em escritorios.html ---
    function getQueryParams() {
        const params = {};
        window.location.search.replace(/[?&]+([^=&]+)=([^&]*)/gi, function(str,key,value) {
            params[key] = decodeURIComponent(value);
        });
        return params;
    }

    function setSelectValue(select, value) {
        if (!select) return;
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].value === value) {
                select.selectedIndex = i;
                return;
            }
        }
    }

    document.addEventListener('DOMContentLoaded', function() {
        // Se estiver na escritorios.html, aplica filtros da query string
        if (window.location.pathname.endsWith('escritorios.html')) {
            const params = getQueryParams();
            const estado = params.estado || '';
            const cidade = params.cidade || '';
            if (estado) {
                setSelectValue(estadoSelect, estado);
                // Atualiza cidades e seleciona cidade se houver
                if (typeof updateCidades === 'function') {
                    updateCidades(estado);
                }
                if (cidade) {
                    setSelectValue(cidadeSelect, cidade);
                }
                // Renderiza resultados filtrados
                if (typeof renderOffices === 'function') {
                    let filtered = offices.filter(ofc => ofc.estado === estado);
                    if (cidade) {
                        filtered = filtered.filter(ofc => ofc.cidade === cidade);
                    }
                    renderOffices(filtered);
                }
            } else {
                // Mostra todos os escritórios por padrão
                if (typeof renderOffices === 'function') {
                    renderOffices(offices);
                }
            }
        }

        // --- CÓDIGO EXISTENTE CONTINUARÁ AQUI ---
    });

});

// Nova lista de escritórios por estado/cidade
const officesData = {
  RN: {
    "Natal": [
      {
        endereco: "Rua Apodi, 365, Tirol, Natal/RN (MATRIZ)",
        telefone: "84 3206.2067"
      },
      {
        endereco: "Av. Lima e Silva, 1590, Lagoa Nova, Natal/RN",
        telefone: "84 3206.2067"
      },
      {
        endereco: "Av. Coronel Estevam, 3571, Nazaré, Natal/RN",
        telefone: "84 99949.2219"
      }
    ],
    "Parnamirim": [
      {
        endereco: "Rua Dr. Carlos Matheus, 487, Centro. Parnamirim/RN",
        telefone: "84 99490.4066"
      }
    ],
    "Assu": [
      {
        endereco: "Av. Senador João Severiano da Câmara, n. 1088, Sala 02, Dom Elizeu, Assu/RN",
        telefone: "84 3331.5768"
      }
    ],
    "Cearamirim": [
      {
        endereco: "Rua Belildes Dantas, 326 Centro, Ceará-Mirim/RN",
        telefone: "84 98815.1303 | 99494.1861 | 99949.2219"
      }
    ],
    "Extremoz": [
      {
        endereco: "Rua Pinheira, 175, Shopping Extremoz, loja 37, Centro.",
        telefone: "84 99949.2219"
      }
    ],
    "Mossoró": [
      {
        endereco: "Av. Exemplo, 123, Centro, Mossoró/RN",
        telefone: "84 98888.8888"
      }
    ]
  },
  PB: {
    "João Pessoa": [
      {
        endereco: "Av. Dom Pedro I 120, Sala 111, Centro - João Pessoa/PB",
        telefone: "83 98799.0824"
      },
      {
        endereco: "Av. Walfredo Macedo Brandão, 1187, Jardim Cidade Universitária, João Pessoa/PB",
        telefone: "83 2177.9562 | 98799.0824"
      },
      {
        endereco: "Av. Princesa Isabel 484, Edifício Parque Center, sala 113, centro - João Pessoa/PB",
        telefone: "83 2177.9562 | 98799.0824"
      },
      {
        endereco: "Parque Solon de Lucena, 530, Loja 04, Centro, Edifício Lagoa Center - João Pessoa/PB",
        telefone: "83 2177.9562 | 98799.0824"
      }
    ],
    "Santa Rita": [
      {
        endereco: "R. Horácio Furtado 195, Centro - Santa Rita/PB - 58300-380",
        telefone: "83 98799.0824"
      }
    ],
    "Guarabira": [
      {
        endereco: "Rua Eugênio Maia, 836, Bairro Novo. Guarabira/PB",
        telefone: "83 98799.0824"
      }
    ],
    "Campina Grande": [
      {
        endereco: "Travessa Dinamerica Alves Correia 181 A, Santa Rosa - Campina Grande/PB, CEP: 58416-680. Ponto de referência: em frente ao INSS do Dinâmica",
        telefone: ""
      }
    ]
  },
  PE: {
    "Recife": [
      {
        endereco: "Rua corredor do bispo, n. 83, Boa Vista - Recife/PE",
        telefone: "81 3788.1101 | 98808.5496"
      },
      {
        endereco: "Rua dos Palmares, 193, Loja 01, Santo Amaro - Recife/PE",
        telefone: "81 99313.0291"
      },
      {
        endereco: "Rua Barão de Souza Leão, 831, Sala 06A, Galeria Brasil, Boa Viagem - Recife/PE",
        telefone: "81 3788.1004 | 98808.5496"
      },
      {
        endereco: "Estrada do Arraial, 3480-A, Casa Amarela - Recife/PE",
        telefone: "81 3037.5710 | 98808.5496"
      }
    ],
    "Olinda": [
      {
        endereco: "Rua Desembargador Tomaz Antonio Guimarães, n.21, Sala 04, Casa caiada - Olinda/PE",
        telefone: "81 99150.2118"
      }
    ],
    "Caruaru": [
      {
        endereco: "Avenida Rui barbosa, 81, mauricio de Nassau, Caruaru-PE, CEP: 55012-080",
        telefone: "81 99410.7235"
      }
    ],
    "Cabo de Santo Agostinho": [
      {
        endereco: "Travessa Antônio Souza Leão, 22, Loja 01, Centro - Cabo de Santo Agostinho/PE",
        telefone: "81 99326.8391"
      }
    ],
    "Garanhuns": [
      {
        endereco: "Praça Dom Moura, 184, Loja 05, Centro - Garanhuns/PE",
        telefone: "87 99168.1111"
      }
    ]
  },
  AL: {
    "Maceió": [
      {
        endereco: "Av. Alm. Álvaro Calheiros, 1077, Sala 03, Jatiuca - Maceió/AL",
        telefone: "82 99122.4423"
      },
      {
        endereco: "Rua Ana Emília de Alencar 115. Santo Amaro - Maceió/AL",
        telefone: "82 99122.4423"
      }
    ]
  }
};

// --- BLOG JURÍDICO: Carregar estaticamente os 3 posts mais recentes do blog.html na index.html ---
// REMOVA OU COMENTE O BLOCO ABAIXO PARA NÃO SOBRESCREVER O HTML GERADO PELO BACKEND
/*
document.addEventListener('DOMContentLoaded', function() {
    if (
        window.location.pathname.endsWith('index.html') ||
        window.location.pathname === '/' ||
        window.location.pathname === '/index'
    ) {
        const blogSection = document.getElementById('blog-juridico-section');
        if (blogSection) {
            // Limpa todo o conteúdo anterior da sessão
            blogSection.innerHTML = '';
            // Adiciona apenas os 3 posts mais recentes (substitua pelo conteúdo real dos posts)
            blogSection.innerHTML = `
                <article class="blog-post-card">
                    <img src="img/blog/post1.jpg" alt="Título do Post 1" class="blog-post-thumb" loading="lazy">
                    <div class="blog-post-content">
                        <h3 class="blog-post-title"><a href="url-do-post-1.html" target="_blank" rel="noopener">Título do Post 1</a></h3>
                        <p class="blog-post-date">01/06/2024</p>
                        <p class="blog-post-excerpt">Resumo do post 1...</p>
                        <a href="url-do-post-1.html" class="blog-post-readmore" target="_blank" rel="noopener">Leia mais</a>
                    </div>
                </article>
                <article class="blog-post-card">
                    <img src="img/blog/post2.jpg" alt="Título do Post 2" class="blog-post-thumb" loading="lazy">
                    <div class="blog-post-content">
                        <h3 class="blog-post-title"><a href="url-do-post-2.html" target="_blank" rel="noopener">Título do Post 2</a></h3>
                        <p class="blog-post-date">20/05/2024</p>
                        <p class="blog-post-excerpt">Resumo do post 2...</p>
                        <a href="url-do-post-2.html" class="blog-post-readmore" target="_blank" rel="noopener">Leia mais</a>
                    </div>
                </article>
                <article class="blog-post-card">
                    <img src="img/blog/post3.jpg" alt="Título do Post 3" class="blog-post-thumb" loading="lazy">
                    <div class="blog-post-content">
                        <h3 class="blog-post-title"><a href="url-do-post-3.html" target="_blank" rel="noopener">Título do Post 3</a></h3>
                        <p class="blog-post-date">10/05/2024</p>
                        <p class="blog-post-excerpt">Resumo do post 3...</p>
                        <a href="url-do-post-3.html" class="blog-post-readmore" target="_blank" rel="noopener">Leia mais</a>
                    </div>
                </article>
            `;
        }
    }
});
*/