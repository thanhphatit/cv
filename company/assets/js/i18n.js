/* Multi-language dictionary, client masking, and 100% data-driven translation helpers. */
(function (global) {
  'use strict';

  function normalizeKey(str) {
    return String(str || '')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:])/g, '$1')
      .replace(/[\s.,]+$/g, '')
      .trim()
      .toLowerCase();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var ORIGINAL_PROFILE_KEY = normalizeKey(
    'Finding a job in a professional environment, respecting each other, and being able to learn and promote, taking advantage of the experience I have accumulated over the past time, and I never fear failure, only lazy people are afraid of failure.'
  );

  var LABELS = {
    en: {
      sections: {
        profile: 'PROFILE',
        knowledge: 'TECHNICAL KNOWLEDGE',
        experience: 'WORK EXPERIENCE',
        education: 'EDUCATION',
        certificates: 'CERTIFICATES',
        freelance: 'FREELANCE',
        links: 'PUBLIC LINKS',
      },
      candidate: {
        nameDisplay: 'Mr. DANG THANH PHAT',
        roleDisplay: 'Senior DevOps | Cloud | SRE Engineer',
        yearsBadge: '{years}+ Years Experience',
        bannerTitle: 'PROFILE',
      },
      profileParagraphs: function (years) {
        return [
          'Senior DevOps, Cloud Infrastructure, and SRE Engineer with ' +
            years +
            '+ years of hands-on experience (since 10/2018) across AWS, Azure, Kubernetes, Infrastructure as Code (Terraform, Ansible), CI/CD & GitOps, and 24/7 observability.',
          'Seeking a professional environment built on mutual respect, continuous learning, and career growth where I can leverage accumulated experience to solve complex engineering challenges.',
        ];
      },
      freelanceRole: 'Freelance DevOps / Cloud Consultant',
      freelancePrefix: 'DevOps & Cloud consulting for: ',
    },
    ja: {
      sections: {
        profile: 'プロフィール・職務要約',
        knowledge: '技術スキル・知識',
        experience: '職務経歴',
        education: '学歴・研修',
        certificates: '資格・修了証',
        freelance: 'フリーランス実績',
        links: '公開リンク',
      },
      candidate: {
        nameDisplay: 'Mr. DANG THANH PHAT（ダン・タン・ファット）',
        roleDisplay: 'シニア DevOps ／ クラウド ／ SRE エンジニア',
        yearsBadge: '実務経験 {years}年以上',
        bannerTitle: 'プロフィール',
      },
      profileParagraphs: function (years) {
        return [
          '2018年10月より DevOps・クラウドインフラ・SRE 分野に従事し、' +
            years +
            '年以上の実務経験を有しております。AWS／Azure 上の高可用クラウド基盤設計、Kubernetes 運用、Terraform（IaC）、CI/CD・GitOps 構築および24時間監視体制の確立を得意としています。',
          '相互尊重と継続的な成長を重んじるプロフェッショナルな環境において、これまで培った技術力と課題解決力を活かし、事業およびシステムの安定成長に貢献してまいります。',
        ];
      },
      freelanceRole: 'フリーランス DevOps ／ クラウドコンサルタント',
      freelancePrefix: 'クラウド・DevOps 技術支援先企業：',
    },
    vi: {
      sections: {
        profile: 'TÓM TẮT HỒ SƠ',
        knowledge: 'KIẾN THỨC & KỸ NĂNG',
        experience: 'KINH NGHIỆM LÀM VIỆC',
        education: 'HỌC VẤN & ĐÀO TẠO',
        certificates: 'CHỨNG CHỈ',
        freelance: 'DỰ ÁN FREELANCE',
        links: 'LIÊN KẾT CÔNG KHAI',
      },
      candidate: {
        nameDisplay: 'Mr. ĐẶNG THÀNH PHÁT',
        roleDisplay: 'Senior DevOps | Cloud | SRE Engineer',
        yearsBadge: 'Hơn {years} năm kinh nghiệm',
        bannerTitle: 'HỒ SƠ NĂNG LỰC',
      },
      profileParagraphs: function (years) {
        return [
          'Kỹ sư Senior DevOps, Hạ tầng Cloud và SRE với hơn ' +
            years +
            ' năm kinh nghiệm thực chiến (từ 10/2018) về AWS, Azure, Kubernetes, Infrastructure as Code (Terraform, Ansible), CI/CD & GitOps và hệ thống giám sát 24/7.',
          'Mong muốn làm việc trong môi trường chuyên nghiệp, tôn trọng lẫn nhau, không ngừng học hỏi và phát triển để vận dụng kinh nghiệm tích lũy giải quyết các bài toán hạ tầng quy mô lớn.',
        ];
      },
      freelanceRole: 'Tư vấn DevOps / Cloud Freelance',
      freelancePrefix: 'Tư vấn & triển khai DevOps/Cloud cho các doanh nghiệp: ',
    },
  };

  var CATEGORY_TRANSLATIONS = {
    ja: {
      'Cloud Computing': 'クラウド基盤',
      'Virtualization & Infrastructure (IaC)': '仮想化・インフラ構築（IaC）',
      'Container & Orchestration': 'コンテナ・オーケストレーション',
      'CI/CD & DevSecOps': 'CI/CD・DevSecOps',
      'Source Control (Git)': 'ソースコード管理（Git）',
      'Monitoring & Logging': '監視・ログ基盤',
      'Security & Networking': 'セキュリティ・ネットワーク',
      'Web & App Servers': 'Web・アプリケーションサーバー',
      'Database & Storage': 'データベース・ストレージ',
      'Mail Server': 'メールサーバー',
      CMS: 'CMS',
      'Language & Development': '開発言語・自動化スクリプト',
      'Platform & Developer Enablement': 'プラットフォーム・開発支援基盤',
    },
    vi: {
      'Cloud Computing': 'Điện toán đám mây (Cloud)',
      'Virtualization & Infrastructure (IaC)': 'Ảo hóa & Hạ tầng (IaC)',
      'Container & Orchestration': 'Container & Điều phối',
      'CI/CD & DevSecOps': 'CI/CD & DevSecOps',
      'Source Control (Git)': 'Quản lý mã nguồn (Git)',
      'Monitoring & Logging': 'Giám sát & Tập trung Log',
      'Security & Networking': 'Bảo mật & Mạng',
      'Web & App Servers': 'Web & App Servers',
      'Database & Storage': 'Cơ sở dữ liệu & Lưu trữ',
      'Mail Server': 'Mail Server',
      CMS: 'CMS',
      'Language & Development': 'Ngôn ngữ & Tự động hóa',
      'Platform & Developer Enablement': 'Nền tảng & Hỗ trợ phát triển',
    },
  };

  var SUBLABEL_TRANSLATIONS = {
    ja: { Others: 'その他' },
    vi: { Others: 'Khác' },
  };

  var ROLE_TRANSLATIONS = {
    ja: {
      'senior devops engineer': 'シニア DevOps エンジニア',
      'devops engineer': 'DevOps エンジニア',
      'devops/system engineer': 'DevOps／システムエンジニア',
    },
    vi: {
      'senior devops engineer': 'Kỹ sư DevOps Cao cấp (Senior DevOps)',
      'devops engineer': 'Kỹ sư DevOps',
      'devops/system engineer': 'Kỹ sư DevOps / Hệ thống',
    },
  };

  var SCHOOL_TRANSLATIONS = {
    ja: {
      'university of technology hcm (hutech)': 'ホーチミン市工科大学（HUTECH）',
      'nhat nghe education jsc': 'Nhat Nghe 教育株式会社（NHAT NGHE EDUCATION JSC）',
      vnpro: 'VNPro ネットワーク研修センター',
    },
    vi: {
      'university of technology hcm (hutech)': 'Đại học Công nghệ TP.HCM (HUTECH)',
      'nhat nghe education jsc': 'Trung tâm Đào tạo Nhất Nghệ (NHAT NGHE)',
      vnpro: 'Trung tâm Đào tạo Mạng VNPro',
    },
  };

  var STUDY_TRANSLATIONS = {
    ja: {
      'information technology': '情報技術専攻',
      network: 'ネットワーク工学',
      'mcsa network administrator 2012': 'MCSA ネットワーク管理者 2012 認定',
      'ccna networking certification': 'CCNA ネットワーク認定資格',
      'cisco vpn network certificate (asa)': 'Cisco VPN ネットワーク認定資格（ASA）',
    },
    vi: {
      'information technology': 'Công nghệ thông tin',
      network: 'Chuyên ngành Mạng máy tính',
      'mcsa network administrator 2012': 'Chứng chỉ Quản trị Mạng MCSA 2012',
      'ccna networking certification': 'Chứng chỉ Mạng CCNA',
      'cisco vpn network certificate (asa)': 'Chứng chỉ Mạng Cisco VPN (ASA)',
    },
  };

  var CERT_TITLE_TRANSLATIONS = {
    ja: {
      'certificate of completion at aws': 'AWS 修了証明書（Certificate of Completion at AWS）',
      'certificate basic': '基礎認定資格（Certificate Basic）',
    },
    vi: {
      'certificate of completion at aws': 'Chứng nhận hoàn thành khóa học AWS',
      'certificate basic': 'Chứng chỉ cơ bản',
    },
  };

  var CERT_ITEM_TRANSLATIONS = {
    ja: {
      architecting: 'Architecting（クラウドアーキテクチャ設計）',
      'big data': 'Big Data（ビッグデータ基盤）',
      'data warehousing': 'Data Warehousing（データウェアハウス）',
      developing: 'Developing（クラウドアプリケーション開発）',
      'devops engineering': 'DevOps Engineering（DevOps エンジニアリング）',
      'practical data science': 'Practical Data Science（実践データサイエンス）',
      'the machine learning pipeline': 'The Machine Learning Pipeline（機械学習パイプライン）',
      'certificate a - b english': '英語検定 A・B（Certificate A - B English）',
      'certificate a - b microsoft office': 'Microsoft Office 検定 A・B',
    },
    vi: {
      architecting: 'Architecting (Kiến trúc Cloud AWS)',
      'big data': 'Big Data',
      'data warehousing': 'Data Warehousing',
      developing: 'Developing on AWS',
      'devops engineering': 'DevOps Engineering on AWS',
      'practical data science': 'Practical Data Science',
      'the machine learning pipeline': 'The Machine Learning Pipeline',
      'certificate a - b english': 'Chứng chỉ Tiếng Anh trình độ A - B',
      'certificate a - b microsoft office': 'Chứng chỉ Tin học văn phòng A - B',
    },
  };

  var FREELANCE_TITLE_TRANSLATIONS = {
    ja: {
      'join freelance companies': 'フリーランス参画企業',
    },
    vi: {
      'join freelance companies': 'Các doanh nghiệp hợp tác Freelance',
    },
  };

  var PROJECT_DISPLAY_MAP = {
    'AIA Viet Nam': {
      masked: {
        ja: '生命保険システム（A社様）',
        vi: 'Khách hàng A (Bảo hiểm Nhân thọ)',
        en: 'Client A (Life Insurance)',
      },
    },
    Prudential: {
      masked: {
        ja: '生命保険システム（P社様）',
        vi: 'Khách hàng P (Bảo hiểm)',
        en: 'Client P (Life Insurance)',
      },
    },
    ADP: {
      masked: {
        ja: 'エンタープライズクラウド基盤（AD社様）',
        vi: 'Khách hàng AD (Enterprise Cloud)',
        en: 'Client AD (Enterprise Cloud)',
      },
    },
    'Chubb Viet Nam': {
      masked: {
        ja: '損害保険クラウド基盤（C社様）',
        vi: 'Khách hàng C (Bảo hiểm AWS)',
        en: 'Client C (AWS Insurance)',
      },
    },
    Davies: {
      masked: {
        ja: 'Monorepo・Terraform IaC基盤（DV社様）',
        vi: 'Khách hàng DV (Terraform & Monorepo)',
        en: 'Client DV (Terraform & Monorepo)',
      },
    },
    DC5: {
      masked: {
        ja: 'GitLab CI/CD基盤（DC社様）',
        vi: 'Khách hàng DC (GitLab CI/CD)',
        en: 'Client DC (GitLab CI/CD)',
      },
    },
  };

  var COMPANY_MASK_MAP = {
    PHARMACITY: {
      ja: '大手リテール・薬局チェーン（EC・基幹基盤）',
      en: 'Leading Retail Pharmacy Chain - HCM',
      vi: 'Chuỗi nhà thuốc bán lẻ hàng đầu - HCM',
    },
    'YOUNET MEDIA': {
      ja: 'デジタルメディア・データ分析企業',
      en: 'Digital Media & Data Analytics Company',
      vi: 'Công ty Truyền thông & Phân tích Dữ liệu',
    },
    'SUTRIX SOLUTIONS': {
      ja: 'ITソリューション開発企業',
      en: 'IT Solutions & Digital Agency',
      vi: 'Công ty Giải pháp CNTT',
    },
  };

  /* Complete 37-bullet exact translation table keyed by normalizeKey(plainText). */
  var RAW_BULLET_TRANSLATIONS = [
    // FPT - AIA Viet Nam (5)
    {
      en: 'Build infra and monitoring, alert with Prometheus and Grafana 24/24 use metrics or new create metrics by python3.',
      ja: 'Prometheus・Grafana を用いた24時間監視・アラート基盤の構築および Python3 によるカスタムメトリクスの開発を担当。',
      vi: 'Xây dựng hạ tầng và hệ thống giám sát, cảnh báo 24/7 với Prometheus & Grafana (sử dụng metric sẵn có hoặc tự phát triển bằng Python3).',
    },
    {
      en: 'Create a new workflow CI/CD from Azure DevOps for the company (Docker, Helm, Kubernetes, Databricks, Config, Release,...)',
      ja: 'Azure DevOps を活用した全社向け CI/CD ワークフロー（Docker、Helm、Kubernetes、Databricks、構成・リリース管理等）を新規構築。',
      vi: 'Thiết kế quy trình CI/CD mới trên Azure DevOps cho toàn công ty (Docker, Helm, Kubernetes, Databricks, Config, Release,...).',
    },
    {
      en: 'Manage infra Kubernetes on Azure',
      ja: 'Azure 上の Kubernetes（AKS）インフラ基盤の構築・運用保守を担当。',
      vi: 'Quản trị và vận hành hạ tầng Kubernetes (AKS) trên nền tảng Azure.',
    },
    {
      en: 'Create and configure Event Hub, Event Grid, Service Bus, API Management, Function App, Load Balance,...',
      ja: 'Event Hub、Event Grid、Service Bus、API Management、Function App、Load Balancer 等の設計・構築・設定を実施。',
      vi: 'Khởi tạo và cấu hình Event Hub, Event Grid, Service Bus, API Management, Function App, Load Balancer,...',
    },
    {
      en: 'Troubleshooting issues from the network, policies, and architecture issues',
      ja: 'ネットワーク、セキュリティポリシー、クラウドアーキテクチャに起因する障害調査および原因特定・復旧対応を実施。',
      vi: 'Điều tra và xử lý các sự cố liên quan đến hệ thống mạng, chính sách bảo mật và kiến trúc hạ tầng.',
    },
    // FPT - Prudential (2)
    {
      en: 'Setup server Postgresql, smtp mail by smtp4dev, Kafka, Kafka-UI, Jenkins,...',
      jaHtml:
        'PostgreSQL サーバー、{smtp4dev} を用いた SMTP メール環境、Kafka、{kafkaUi}、Jenkins 等の構築・設定を担当。',
      viHtml:
        'Cài đặt và cấu hình máy chủ PostgreSQL, SMTP mail với {smtp4dev}, Kafka, {kafkaUi}, Jenkins,...',
      ja: 'PostgreSQL サーバー、smtp4dev を用いた SMTP メール環境、Kafka、Kafka-UI、Jenkins 等の構築・設定を担当。',
      vi: 'Cài đặt và cấu hình máy chủ PostgreSQL, SMTP mail với smtp4dev, Kafka, Kafka-UI, Jenkins,...',
    },
    {
      en: 'Build pipeline Jenkins to deploy for services',
      ja: '各アプリケーションサービス向けの Jenkins デプロイパイプラインを構築。',
      vi: 'Xây dựng pipeline Jenkins để triển khai tự động cho các service.',
    },
    // FPT - ADP (1)
    {
      en: 'Build AKS, Azure Cloud, CI/CD Azure DevOps, Coverity, Black Duck, SonarQube...',
      ja: 'AKS・Azure Cloud 基盤、Azure DevOps CI/CD、および DevSecOps 静的解析／脆弱性スキャン（Coverity、Black Duck、SonarQube 等）を構築。',
      vi: 'Triển khai AKS, Azure Cloud, CI/CD Azure DevOps và tích hợp quét bảo mật Coverity, Black Duck, SonarQube...',
    },
    // FPT - Chubb Viet Nam (1)
    {
      en: 'Build infra AWS cloud with IaC: Network, VPN site to site, RDS, Private Link...',
      ja: 'IaC を用いた AWS クラウド基盤（VPC ネットワーク、Site-to-Site VPN、RDS、Private Link 等）の構築を担当。',
      vi: 'Xây dựng hạ tầng AWS Cloud bằng IaC: Network, VPN Site-to-Site, RDS, Private Link...',
    },
    // FPT - Leader (3)
    {
      en: 'Build infra Azure cloud with IaC: Network, Container Registry, Function App, Service Bus, Virtual Machines, Kubernetes, Storage Account, AI, Communication, CosmosDB, MSSQL, PostgreSQL,...',
      ja: 'IaC による Azure クラウド基盤（Network、ACR、Function App、Service Bus、VM、Kubernetes、Storage、AI、Communication、CosmosDB、MSSQL、PostgreSQL 等）を構築。',
      vi: 'Xây dựng hạ tầng Azure Cloud bằng IaC: Network, Container Registry, Function App, Service Bus, VM, Kubernetes, Storage Account, AI, Communication, CosmosDB, MSSQL, PostgreSQL,...',
    },
    {
      en: 'Build CI/CD with Azure DevOps with workflow GitOps.',
      ja: 'Azure DevOps と GitOps ワークフローを組み合わせた自動 CI/CD パイプラインを構築。',
      vi: 'Xây dựng hệ thống CI/CD trên Azure DevOps theo mô hình GitOps.',
    },
    {
      en: 'Diagram and design the architecture cloud of the project.',
      ja: 'プロジェクト全体のクラウドシステム構成図作成およびアーキテクチャ設計を主導。',
      vi: 'Vẽ sơ đồ và thiết kế kiến trúc hệ thống Cloud cho các dự án.',
    },
    // FPT - Davies (1)
    {
      en: 'Code Terraform (IaC), build CI/CD with NX Cloud in Monorepo.',
      ja: 'Terraform（IaC）の実装および Monorepo 環境における NX Cloud 連携 CI/CD パイプラインを構築。',
      vi: 'Viết mã Terraform (IaC) và xây dựng CI/CD với NX Cloud trong kiến trúc Monorepo.',
    },
    // FPT - DC5 (1)
    {
      en: 'Code Pipeline GitLab CI, build source with CI/CD GitLab.',
      ja: 'GitLab CI パイプラインを実装し、ソースコードの自動ビルドおよびデプロイフローを構築。',
      vi: 'Viết Pipeline GitLab CI để tự động hóa quá trình build và triển khai mã nguồn.',
    },
    // PHARMACITY (12)
    {
      en: 'Build infra and monitoring, alert with Prometheus and Grafana 24/24 use metrics or new create metrics by python3',
      ja: 'Prometheus・Grafana による24時間監視・アラート基盤の構築および Python3 によるカスタムメトリクス開発を担当。',
      vi: 'Xây dựng hạ tầng và hệ thống giám sát, cảnh báo 24/7 với Prometheus & Grafana (tích hợp custom metrics bằng Python3).',
    },
    {
      en: 'Create a script to auto backup rds to s3, Jenkins, and support for the work (Bash, Batch, Python, AutoIT)',
      ja: 'RDS から S3 への自動バックアップスクリプト作成、Jenkins 自動化、および業務支援スクリプト（Bash、Batch、Python、AutoIT）を開発。',
      vi: 'Viết script tự động sao lưu RDS sang S3, tích hợp Jenkins và hỗ trợ vận hành bằng Bash, Batch, Python, AutoIT.',
    },
    {
      en: 'Build and manage infra Kubernetes (AWS and Digital Ocean)',
      ja: 'AWS および Digital Ocean 上の Kubernetes インフラ基盤を構築・運用管理。',
      vi: 'Xây dựng và quản trị hạ tầng Kubernetes trên AWS và Digital Ocean.',
    },
    {
      en: 'Build and manage infra CI/CD workflow with Jenkins and CircleCI for project',
      ja: 'プロジェクト向けに Jenkins および CircleCI を用いた CI/CD ワークフローを構築・管理。',
      vi: 'Xây dựng và quản lý quy trình CI/CD cho các dự án bằng Jenkins và CircleCI.',
    },
    {
      en: 'Build and manage infra API Gateway with Krakend config multi build',
      ja: 'KrakenD（マルチビルド設定対応）を用いた API Gateway インフラを構築・運用。',
      vi: 'Xây dựng và vận hành hạ tầng API Gateway với Krakend hỗ trợ cấu hình multi-build.',
    },
    {
      en: 'Build and manage project timekeeper for HR on VNG Cloud',
      ja: 'VNG Cloud 上で人事部向け勤怠管理システム（Timekeeper）のインフラを構築・運用。',
      vi: 'Triển khai và quản trị hạ tầng dự án chấm công cho phòng Nhân sự trên VNG Cloud.',
    },
    {
      en: 'Build and manage infra Logs with FEK (Filebeat, Elasticsearch, Kibana), scan SonarQube',
      ja: 'FEK（Filebeat、Elasticsearch、Kibana）による統合ログ基盤の構築および SonarQube コード品質スキャンを運用。',
      vi: 'Xây dựng hệ thống log tập trung FEK (Filebeat, Elasticsearch, Kibana) và quét chất lượng mã nguồn bằng SonarQube.',
    },
    {
      en: 'Create Terraform for service AWS (EKS, RDS, Redis,...)',
      ja: 'AWS サービス（EKS、RDS、Redis 等）向けの Terraform モジュールを設計・実装。',
      vi: 'Viết mã Terraform để triển khai các dịch vụ AWS (EKS, RDS, Redis,...).',
    },
    {
      en: 'Create and config RDS, SES, S3 CDN, Route53, ElastiCache with Redis, IAM,... on Cloud AWS',
      ja: 'AWS 上の RDS、SES、S3 CDN、Route 53、ElastiCache（Redis）、IAM 等の設計・構築・設定を担当。',
      vi: 'Khởi tạo và cấu hình RDS, SES, S3 CDN, Route 53, ElastiCache (Redis), IAM,... trên AWS Cloud.',
    },
    {
      en: 'Managing virtual machine and storage AWS, Digital Ocean, VNG Cloud, GCP',
      ja: 'AWS、Digital Ocean、VNG Cloud、GCP にまたがる仮想マシンおよびストレージリソースを一元管理。',
      vi: 'Quản trị máy chủ ảo và hệ thống lưu trữ đa đám mây (AWS, Digital Ocean, VNG Cloud, GCP).',
    },
    {
      en: 'Troubleshooting issues from network, policies, architecture issues',
      ja: 'ネットワーク、アクセス制御ポリシー、システムアーキテクチャに関する障害調査と解決対応を担当。',
      vi: 'Xử lý các sự cố về mạng, phân quyền bảo mật và kiến trúc hệ thống.',
    },
    {
      en: 'Cloud security management (WAF, Whitelist, etc.), security inbound with Cloudflare firewall rule',
      ja: 'WAF・IP ホワイトリスト等のクラウドセキュリティ管理および Cloudflare ファイアウォールルールによるインバウンド防御を実施。',
      vi: 'Quản lý bảo mật Cloud (WAF, IP Whitelist,...) và bảo vệ lưu lượng vào bằng Cloudflare Firewall Rules.',
    },
    // YOUNET MEDIA (5)
    {
      en: 'Build infrastructure and 24/7 monitoring (Prometheus and Grafana) create metrics by python to the health of applications',
      ja: 'インフラ構築および Prometheus・Grafana による24時間監視基盤（Python 製アプリケーション健全性メトリクスを含む）を整備。',
      vi: 'Xây dựng hạ tầng và giám sát 24/7 (Prometheus & Grafana), viết custom metrics bằng Python theo dõi sức khỏe ứng dụng.',
    },
    {
      en: 'Script to automate daily operations supporting the work by (AutoIT, Python, Bash Shell, PowerShell,...) combining REST API, resolving and troubleshooting IT problems',
      ja: 'AutoIT、Python、Bash、PowerShell と REST API を連携した日常運用自動化スクリプトを作成し、IT 課題の解決と障害対応を実施。',
      vi: 'Viết script tự động hóa vận hành hằng ngày (AutoIT, Python, Bash, PowerShell,...) kết hợp REST API và xử lý sự cố IT.',
    },
    {
      en: 'Building a kubernetes infrastructure with full set of service: ELK, Nginx, Jenkins, Database,...',
      ja: 'ELK、Nginx、Jenkins、データベース等のフルスタックサービスを備えた Kubernetes 基盤を構築。',
      vi: 'Xây dựng hạ tầng Kubernetes với đầy đủ dịch vụ đi kèm: ELK, Nginx, Jenkins, Database,...',
    },
    {
      en: 'Managing CI/CD workflow, infrastructure of projects through multiple platforms',
      ja: 'マルチプラットフォーム環境における各プロジェクトの CI/CD ワークフローおよびインフラ基盤を統括管理。',
      vi: 'Quản trị quy trình CI/CD và hạ tầng các dự án trên nhiều nền tảng khác nhau.',
    },
    // SUTRIX SOLUTIONS (6)
    {
      en: 'Build app, source web by Jenkins with Pipeline groovy code',
      ja: 'Jenkins（Groovy Pipeline スクリプト）を用いたアプリケーションおよび Web ソースの自動ビルド環境を構築。',
      vi: 'Thiết lập build ứng dụng và mã nguồn Web tự động trên Jenkins bằng Pipeline Groovy.',
    },
    {
      en: 'Building the workflow of DevOps process for application',
      ja: 'アプリケーション開発・リリースに向けた標準 DevOps プロセスおよびワークフローを策定・構築。',
      vi: 'Xây dựng quy trình vận hành DevOps chuẩn cho việc phát triển và phát hành ứng dụng.',
    },
    {
      en: 'Develop Sutrix IT Asset Management device management software for Team IT',
      jaHtml: 'IT チーム向けの資産・端末管理ソフトウェア「{sutrix} IT Asset Management」を開発。',
      viHtml: 'Phát triển phần mềm quản lý thiết bị {sutrix} IT Asset Management cho đội ngũ IT.',
      ja: 'IT チーム向けの資産・端末管理ソフトウェア「Sutrix IT Asset Management」を開発。',
      vi: 'Phát triển phần mềm quản lý thiết bị Sutrix IT Asset Management cho đội ngũ IT.',
    },
    {
      en: 'Write Tools Auto Install Setup Ubuntu/Windows machine for Team IT',
      ja: 'IT チーム向けに Ubuntu／Windows 端末の自動インストール・初期セットアップツールを開発。',
      vi: 'Viết công cụ tự động cài đặt và thiết lập máy trạm Ubuntu/Windows cho đội ngũ IT.',
    },
    {
      en: 'Manage server room, Network system in the company, set up computer/setup mail, printer, copier, software for new employees, check and fix hardware and software errors when replacing equipment damage, configuration management system Router, Switch,...',
      ja: '社内サーバールームおよびネットワーク基盤（Router・Switch 設定管理）の運用、新入社員向け PC・メール・プリンタ・複合機・ソフトウェア環境構築、ハードウェア／ソフトウェア障害対応を担当。',
      vi: 'Quản trị phòng server, hệ thống mạng (Router, Switch,...), cấp phát máy tính/mail/máy in/phần mềm cho nhân viên mới và sửa chữa sự cố phần cứng/phần mềm.',
    },
    {
      en: 'Support Linux and Windows users during use',
      ja: 'Linux および Windows 利用者に対する日々の技術サポートを実施。',
      vi: 'Hỗ trợ kỹ thuật cho người dùng Linux và Windows trong quá trình làm việc.',
    },
  ];

  var BULLET_LOOKUP = {};
  RAW_BULLET_TRANSLATIONS.forEach(function (entry) {
    BULLET_LOOKUP[normalizeKey(entry.en)] = entry;
  });

  function formatPeriod(period, lang) {
    var clean = String(period || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    if (lang === 'ja') {
      return clean
        .replace(/(\d{1,2})\/(\d{4})/g, function (_, m, y) {
          return y + '年' + (m.length === 1 ? '0' + m : m) + '月';
        })
        .replace(/\s*-\s*NOW/i, '～現在')
        .replace(/\s*[-–]\s*/g, '～');
    }
    if (lang === 'vi') {
      return clean.replace(/\s*-\s*NOW/i, ' – Hiện tại').replace(/\s*-\s*/g, ' – ');
    }
    return clean.replace(/\s*-\s*NOW/i, ' – Present').replace(/\s*-\s*/g, ' – ');
  }

  function translateProfile(summaryText, years, lang) {
    var L = LABELS[lang] || LABELS.en;
    if (!summaryText || normalizeKey(summaryText) === ORIGINAL_PROFILE_KEY) {
      return L.profileParagraphs(years);
    }
    // If the user later writes custom profile text in /index.html, show it automatically.
    return [summaryText];
  }

  function maskClientName(name, lang, enabled) {
    if (!enabled) {
      if (/^Leader\s*\(/i.test(name)) {
        if (lang === 'ja') return name.replace(/^Leader\s*\((.+)\)$/i, 'リーダー（$1）');
        if (lang === 'vi') return name.replace(/^Leader\s*\((.+)\)$/i, 'Trưởng nhóm ($1)');
      }
      return name;
    }
    if (PROJECT_DISPLAY_MAP[name]) {
      return PROJECT_DISPLAY_MAP[name].masked[lang] || PROJECT_DISPLAY_MAP[name].masked.en;
    }
    if (/^Leader\s*\(/i.test(name)) {
      if (lang === 'ja') return '複数エンタープライズ案件（DevOpsリーダー）';
      if (lang === 'vi') return 'Các dự án Enterprise Cloud (DevOps Leader)';
      return 'Enterprise Cloud Projects (DevOps Leader)';
    }
    if (COMPANY_MASK_MAP[name]) {
      return COMPANY_MASK_MAP[name][lang] || COMPANY_MASK_MAP[name].en;
    }
    var initial = String(name || 'C').trim().charAt(0).toUpperCase();
    return lang === 'ja' ? initial + '社様' : 'Client ' + initial;
  }

  function translateCategory(name, lang) {
    if (lang === 'en') return name;
    return (CATEGORY_TRANSLATIONS[lang] || {})[name] || name;
  }

  function translateSubLabel(label, lang) {
    if (lang === 'en') return label;
    return (SUBLABEL_TRANSLATIONS[lang] || {})[label] || label;
  }

  function translateRole(role, lang) {
    if (lang === 'en') return role;
    return (ROLE_TRANSLATIONS[lang] || {})[normalizeKey(role)] || role;
  }

  function translateEducation(edu, lang) {
    if (lang === 'en') {
      return {
        school: edu.school,
        studies: edu.studies,
        year: formatPeriod(edu.year, lang),
      };
    }
    var sMap = SCHOOL_TRANSLATIONS[lang] || {};
    var stMap = STUDY_TRANSLATIONS[lang] || {};
    return {
      school: sMap[normalizeKey(edu.school)] || edu.school,
      studies: (edu.studies || []).map(function (st) {
        return stMap[normalizeKey(st)] || st;
      }),
      year: formatPeriod(edu.year, lang),
    };
  }

  function translateCertificate(cert, lang) {
    if (lang === 'en') {
      return { title: cert.title, year: cert.year, items: cert.items };
    }
    var tMap = CERT_TITLE_TRANSLATIONS[lang] || {};
    var iMap = CERT_ITEM_TRANSLATIONS[lang] || {};
    return {
      title: tMap[normalizeKey(cert.title)] || cert.title,
      year: cert.year,
      items: (cert.items || []).map(function (item) {
        return {
          text: iMap[normalizeKey(item.text)] || item.text,
          href: item.href,
        };
      }),
    };
  }

  function translateFreelanceTitle(title, lang) {
    if (lang === 'en') return title;
    return (FREELANCE_TITLE_TRANSLATIONS[lang] || {})[normalizeKey(title)] || title;
  }

  function translateBulletHtml(bulletObj, lang) {
    if (lang === 'en') {
      return bulletObj.html || escapeHtml(bulletObj.text);
    }
    var entry = BULLET_LOOKUP[normalizeKey(bulletObj.text)];
    if (!entry) {
      return bulletObj.html || escapeHtml(bulletObj.text);
    }
    var htmlKey = lang === 'ja' ? 'jaHtml' : 'viHtml';
    if (entry[htmlKey]) {
      return entry[htmlKey]
        .replace(
          '{smtp4dev}',
          '<a href="https://github.com/rnwood/smtp4dev" target="_blank" rel="noopener noreferrer">smtp4dev</a>'
        )
        .replace(
          '{kafkaUi}',
          '<a href="https://docs.kafka-ui.provectus.io" target="_blank" rel="noopener noreferrer">Kafka-UI</a>'
        )
        .replace(
          '{sutrix}',
          '<a href="https://sutrixgroup.com" target="_blank" rel="noopener noreferrer">Sutrix</a>'
        );
    }
    return escapeHtml(entry[lang] || bulletObj.text);
  }

  /* Plain text translation with link metadata for DOCX exporter. */
  function translateBulletPlain(bulletObj, lang) {
    var entry = BULLET_LOOKUP[normalizeKey(bulletObj.text)];
    if (lang === 'en' || !entry) {
      return bulletObj.text;
    }
    return entry[lang] || bulletObj.text;
  }

  global.CVI18n = {
    LABELS: LABELS,
    BULLET_LOOKUP: BULLET_LOOKUP,
    normalizeKey: normalizeKey,
    formatPeriod: formatPeriod,
    translateProfile: translateProfile,
    maskClientName: maskClientName,
    translateCategory: translateCategory,
    translateSubLabel: translateSubLabel,
    translateRole: translateRole,
    translateEducation: translateEducation,
    translateCertificate: translateCertificate,
    translateFreelanceTitle: translateFreelanceTitle,
    translateBulletHtml: translateBulletHtml,
    translateBulletPlain: translateBulletPlain,
  };
})(window);
