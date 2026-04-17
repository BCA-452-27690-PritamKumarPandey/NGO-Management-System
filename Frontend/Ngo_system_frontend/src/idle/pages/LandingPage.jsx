import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { API_BASE_URL } from "../../utils/apiBase";
import Particles from "react-tsparticles";
import { loadFull } from "tsparticles";
import {
  Heart,
  Users,
  Target,
  DollarSign,
  Star,
  ArrowRight,
  Shield,
  Globe,
  Award,
  TrendingUp,
  Sparkles,
  CheckCircle,
  HandHeart,
  Leaf,
  Building,
  Calendar,
  MapPin,
  Medal,
  Clock,
  ShieldCheck,
  Globe2,
  Users2,
  Target as TargetIcon,
  Bell,
  FileText,
  HeartHandshake,
  Sprout,
  Cloud,
  Sun,
  Droplets,
  TreePine,
  Mountain,
  Lightbulb,
  BadgeCheck,
  BarChart3,
  Network,
  PhoneCall,
  Mail,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  BookOpen,
  Home,
  Briefcase,
  Newspaper,
  FileSearch,
  HandCoins,
  GraduationCap,
  Stethoscope,
  Users as UsersIcon,
  School,
  Shield as ShieldIcon,
  FileBarChart,
  Download,
  ChevronRight,
  CalendarDays,
  Map,
  ExternalLink,
  Phone,
  Mail as MailIcon,
  MessageCircle,
  Menu,
  X
} from "lucide-react";

// --- Static Data with Proper Images ---
let STATIC_DATA = {
  hero: {
    title: "Together We Can Heal Our World",
    subtitle: "Join our global movement for sustainable change. Every donation, every volunteer hour, every action creates ripples of hope across communities worldwide.",
    ctaText: "Join Our Mission",
    ctaLink: "/signup",
    bg: "https://images.pexels.com/photos/6646917/pexels-photo-6646917.jpeg?auto=compress&cs=tinysrgb&w=1600",
  },
  features: [
    {
      icon: <HandHeart className="w-10 h-10" />,
      title: "Direct Impact Donations",
      description: "See exactly where your donations go with our transparent tracking system. 100% of funds reach intended causes.",
      color: "from-emerald-400 to-green-500",
      image: "https://images.pexels.com/photos/6646868/pexels-photo-6646868.jpeg?auto=compress&cs=tinysrgb&w=800",
      imageAlt: "People helping each other"
    },
    {
      icon: <Users2 className="w-10 h-10" />,
      title: "Global Volunteer Network",
      description: "Join 10,000+ volunteers across 80 countries. Choose projects that match your skills and availability.",
      color: "from-amber-400 to-orange-500",
      image: "https://images.pexels.com/photos/6995223/pexels-photo-6995223.jpeg?auto=compress&cs=tinysrgb&w=800",
      imageAlt: "Volunteers working together"
    },
    {
      icon: <Leaf className="w-10 h-10" />,
      title: "Sustainable Development",
      description: "Environmental conservation projects that create lasting change for future generations.",
      color: "from-lime-400 to-emerald-500",
      image: "https://images.pexels.com/photos/9691769/pexels-photo-9691769.jpeg?auto=compress&cs=tinysrgb&w=800",
      imageAlt: "Sustainable farming"
    },
    {
      icon: <Building className="w-10 h-10" />,
      title: "Community Empowerment",
      description: "Building self-sufficient communities through education, healthcare, and economic opportunities.",
      color: "from-green-400 to-teal-500",
      image: "https://images.pexels.com/photos/6646942/pexels-photo-6646942.jpeg?auto=compress&cs=tinysrgb&w=800",
      imageAlt: "Community building"
    },
  ],
  stats: [
    {
      label: "Lives Transformed",
      value: "250,000+",
      icon: <HeartHandshake className="w-7 h-7" />,
      trend: "+42%",
      description: "Families supported worldwide"
    },
    {
      label: "Active Volunteers",
      value: "10,500+",
      icon: <Users className="w-7 h-7" />,
      trend: "+28%",
      description: "Across 80 countries"
    },
    {
      label: "Projects Completed",
      value: "850+",
      icon: <TargetIcon className="w-7 h-7" />,
      trend: "+35%",
      description: "Sustainable initiatives"
    },
    {
      label: "Total Impact",
      value: "$28M+",
      icon: <DollarSign className="w-7 h-7" />,
      trend: "+48%",
      description: "Funds deployed effectively"
    },
  ],
  projects: [
    {
      title: "Clean Water Initiative",
      icon: <Droplets className="w-8 h-8" />,
      progress: 85,
      donors: 1240,
      color: "bg-blue-500",
      location: "Rural India",
      status: "Ongoing",
      image: "https://images.pexels.com/photos/6646918/pexels-photo-6646918.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      title: "Education For All",
      icon: <Lightbulb className="w-8 h-8" />,
      progress: 92,
      donors: 2150,
      color: "bg-amber-500",
      location: "Nepal & Bangladesh",
      status: "Ongoing",
      image: "https://images.pexels.com/photos/5428011/pexels-photo-5428011.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      title: "Reforestation Program",
      icon: <TreePine className="w-8 h-8" />,
      progress: 78,
      donors: 980,
      color: "bg-emerald-500",
      location: "Amazon Rainforest",
      status: "Ongoing",
      image: "https://images.pexels.com/photos/3862130/pexels-photo-3862130.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      title: "Healthcare Access",
      icon: <Heart className="w-8 h-8" />,
      progress: 95,
      donors: 3100,
      color: "bg-red-500",
      location: "Sub-Saharan Africa",
      status: "Ongoing",
      image: "https://images.pexels.com/photos/6646919/pexels-photo-6646919.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
  ],
  focusAreas: [
    {
      title: "Education",
      icon: <GraduationCap className="w-10 h-10" />,
      description: "Quality education for underprivileged children",
      color: "from-blue-400 to-cyan-500"
    },
    {
      title: "Women Empowerment",
      icon: <UsersIcon className="w-10 h-10" />,
      description: "Skill development and economic independence",
      color: "from-pink-400 to-rose-500"
    },
    {
      title: "Health & Nutrition",
      icon: <Stethoscope className="w-10 h-10" />,
      description: "Healthcare access and nutrition programs",
      color: "from-red-400 to-orange-500"
    },
    {
      title: "Environment",
      icon: <Leaf className="w-10 h-10" />,
      description: "Conservation and sustainable practices",
      color: "from-green-400 to-emerald-500"
    },
    {
      title: "Child Welfare",
      icon: <Heart className="w-10 h-10" />,
      description: "Protection and development of children",
      color: "from-purple-400 to-violet-500"
    },
  ],
  successStories: [
    {
      name: "Rahul Sharma",
      role: "Beneficiary",
      quote: "Thanks to the education program, I'm now the first in my family to attend college.",
      image: "https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      name: "Maria Gonzalez",
      role: "Volunteer",
      quote: "Volunteering here changed my perspective on life. Seeing direct impact is priceless.",
      image: "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      name: "David Chen",
      role: "Donor",
      quote: "The transparency reports made me confident that my donations were being used effectively.",
      image: "https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&w=400"
    }
  ],
  newsEvents: [
    {
      title: "Annual Charity Gala 2024",
      date: "Dec 15, 2024",
      type: "Event",
      icon: <CalendarDays className="w-5 h-5" />,
      image: "https://images.pexels.com/photos/6646920/pexels-photo-6646920.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      title: "Tree Plantation Drive",
      date: "Jan 20, 2025",
      type: "Campaign",
      icon: <TreePine className="w-5 h-5" />,
      image: "https://images.pexels.com/photos/6646921/pexels-photo-6646921.jpeg?auto=compress&cs=tinysrgb&w=400"
    },
    {
      title: "Annual Report 2023",
      date: "Published",
      type: "Report",
      icon: <FileBarChart className="w-5 h-5" />,
      image: "https://images.pexels.com/photos/6646922/pexels-photo-6646922.jpeg?auto=compress&cs=tinysrgb&w=400"
    }
  ],
  partners: [
    { name: "UNICEF", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/UNICEF_Logo.svg/2560px-UNICEF_Logo.svg.png" },
    { name: "World Bank", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/World_Bank_logo.svg/2560px-World_Bank_logo.svg.png" },
    { name: "Microsoft", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/2560px-Microsoft_logo.svg.png" },
    { name: "Google.org", logo: "https://www.gstatic.com/images/branding/product/1x/google_favicon_64dp.png" }
  ]
};

// Map simple string icon names (from backend) to Lucide icons used here
const iconMap = {
  FiStar: <Star className="w-10 h-10" />,
  FiTarget: <Target className="w-10 h-10" />,
  FiGlobe: <Globe className="w-10 h-10" />,
  FiTrendingUp: <TrendingUp className="w-7 h-7" />,
  defaultFeature: <CheckCircle className="w-10 h-10" />,
  defaultStat: <BarChart3 className="w-7 h-7" />
};

function mapFeatureIcon(name) {
  return iconMap[name] || iconMap.defaultFeature;
}

function mapStatIcon(name) {
  return iconMap[name] || iconMap.defaultStat;
}

// --- Features Section Component ---
const FeaturesSection = () => {
  const [activeFeature, setActiveFeature] = useState(0);

  return (
    <section id="features" className="relative py-24 bg-gradient-to-b from-emerald-50 to-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <Star className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Why Choose Us</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Making a <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Real Difference</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Our approach combines innovation with compassion to create sustainable impact.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Features List */}
          <div className="space-y-6">
            {STATIC_DATA.features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                whileHover={{ x: 10 }}
                onClick={() => setActiveFeature(i)}
                className={`p-6 rounded-2xl cursor-pointer transition-all duration-300 ${activeFeature === i
                  ? 'bg-gradient-to-r from-emerald-100 to-emerald-50 border-l-4 border-emerald-600'
                  : 'bg-white hover:bg-gray-50 border-l-4 border-transparent shadow-sm'
                  }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white`}>
                    {feature.icon}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-gray-600">{feature.description}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Feature Image */}
          <motion.div
            key={activeFeature}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="relative"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img
                src={STATIC_DATA.features[activeFeature].image}
                alt={STATIC_DATA.features[activeFeature].imageAlt}
                className="w-full h-96 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/80 to-transparent"></div>
              <div className="absolute bottom-0 left-0 right-0 p-8">
                <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r ${STATIC_DATA.features[activeFeature].color} mb-4`}>
                  <CheckCircle className="w-5 h-5 text-white" />
                  <span className="font-bold text-white">Active Project</span>
                </div>
                <h3 className="text-2xl font-bold text-white">
                  {STATIC_DATA.features[activeFeature].title}
                </h3>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

// --- Projects Section Component ---
const ProjectsSection = () => {
  return (
    <section id="projects" className="relative py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <Target className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Active Projects</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Current <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Initiatives</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Join us in these ongoing projects that are creating meaningful change.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {STATIC_DATA.projects.map((project, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -10 }}
              className="group relative bg-white rounded-2xl shadow-lg hover:shadow-xl border border-gray-100 overflow-hidden"
            >
              <div className="h-48 overflow-hidden">
                <img
                  src={project.image}
                  alt={project.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <div className="p-6">
                <div className={`w-12 h-12 rounded-xl ${project.color} flex items-center justify-center text-white mb-4`}>
                  {project.icon}
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-3">{project.title}</h3>

                <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                  <MapPin className="w-4 h-4" />
                  <span>{project.location}</span>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>{project.progress}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full ${project.color} rounded-full`}
                      initial={{ width: "0%" }}
                      whileInView={{ width: `${project.progress}%` }}
                      transition={{ duration: 1, delay: i * 0.2 }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Users className="w-4 h-4" />
                    <span>{project.donors.toLocaleString()} donors</span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">
                    {project.status}
                  </span>
                </div>

                {/* Hover Action */}
                <motion.div
                  className="mt-6 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-full py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-green-600 text-white font-semibold"
                  >
                    Support This Project
                  </motion.button>
                </motion.div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* View All Projects Button */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-center mt-12"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-8 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 text-white font-semibold hover:shadow-lg transition-all"
          >
            View All Projects
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
};

// --- Stats Section Component ---
const StatsSection = () => {
  return (
    <section id="stats" className="relative py-24 bg-emerald-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {STATIC_DATA.stats.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -5 }}
              className="relative p-8 rounded-2xl bg-white shadow-lg"
            >
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-amber-100 flex items-center justify-center text-emerald-600">
                    {stat.icon}
                  </div>
                  <div className="text-right">
                    <div className="text-sm px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                      {stat.trend}
                    </div>
                  </div>
                </div>

                <div className="text-4xl font-bold text-gray-900 mb-2">
                  {typeof stat.value === 'string' && stat.value.includes('+') ? (
                    <>
                      {stat.value.split('+')[0]}
                      <span className="text-emerald-600">+</span>
                    </>
                  ) : (
                    stat.value
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-gray-900">{stat.label}</h3>
                  <p className="text-gray-600 text-sm">{stat.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Impact Statement */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-center mt-16 pt-16 border-t border-gray-200"
        >
          <p className="text-2xl text-gray-700 italic max-w-3xl mx-auto">
            "Every number represents a life touched, a community transformed, and a step toward a better world."
          </p>
        </motion.div>
      </div>
    </section>
  );
};

// --- About Section ---
const AboutSection = () => {
  return (
    <section id="about" className="relative py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">About Our NGO</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Creating Hope, <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Transforming Lives</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-3xl mx-auto leading-relaxed">
            {STATIC_DATA.about?.description || (
              `Founded in 2010, HopeForAll has been at the forefront of sustainable development,
              reaching millions across 80+ countries with our innovative programs and dedicated team.`
            )}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {/* Mission */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="p-8 rounded-2xl bg-emerald-50 border border-emerald-100"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mb-6">
              <TargetIcon className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h3>
            <p className="text-gray-600">
              To empower underprivileged communities through sustainable development programs
              that create lasting change and foster self-reliance.
            </p>
          </motion.div>

          {/* Vision */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="p-8 rounded-2xl bg-amber-50 border border-amber-100"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mb-6">
              <Globe className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Our Vision</h3>
            <p className="text-gray-600">
              A world where every individual has access to education, healthcare,
              and opportunities to reach their full potential.
            </p>
          </motion.div>

          {/* Values */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="p-8 rounded-2xl bg-green-50 border border-green-100"
          >
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center mb-6">
              <Heart className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Our Values</h3>
            <ul className="space-y-3 text-gray-600">
              <li className="flex items-center gap-2">✓ Transparency & Accountability</li>
              <li className="flex items-center gap-2">✓ Community Partnership</li>
              <li className="flex items-center gap-2">✓ Sustainable Impact</li>
              <li className="flex items-center gap-2">✓ Compassion & Respect</li>
            </ul>
          </motion.div>
        </div>

        {/* Years of Impact */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="text-center p-8 rounded-3xl bg-gradient-to-r from-emerald-600 to-amber-500 text-white"
        >
          <div className="flex flex-wrap justify-center items-center gap-12">
            <div className="text-center">
              <div className="text-5xl font-bold text-white mb-2">14+</div>
              <div className="text-white/90">Years of Service</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-white mb-2">80+</div>
              <div className="text-white/90">Countries Reached</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-white mb-2">500+</div>
              <div className="text-white/90">Team Members</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-white mb-2">25+</div>
              <div className="text-white/90">Global Awards</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

// --- Focus Areas Section ---
const FocusAreasSection = () => {
  return (
    <section id="focus" className="relative py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <TargetIcon className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Our Focus Areas</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Making Impact <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Where It Matters</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            We focus on key areas that create sustainable change and empower communities for generations.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {STATIC_DATA.focusAreas.map((area, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -10 }}
              className="group relative p-6 rounded-2xl bg-white shadow-lg hover:shadow-xl border border-gray-100 transition-all duration-500"
            >
              <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${area.color} flex items-center justify-center text-white mb-6`}>
                {area.icon}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">{area.title}</h3>
              <p className="text-gray-600 text-sm">{area.description}</p>
              <motion.div
                className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"
                whileHover={{ x: 5 }}
              >
                <ChevronRight className="w-5 h-5 text-emerald-600" />
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// --- How You Can Help Section ---
const HelpSection = () => {
  const navigate = useNavigate();

  const helpOptions = [
    {
      title: "Donate",
      description: "Support our programs with a one-time or recurring donation",
      icon: <HandCoins className="w-8 h-8" />,
      action: "Donate Now",
      path: "/donate"
    },
    {
      title: "Volunteer",
      description: "Join our global network of dedicated volunteers",
      icon: <HandHeart className="w-8 h-8" />,
      action: "Join as Volunteer",
      path: "/volunteer"
    },
    {
      title: "Fundraise",
      description: "Start your own fundraiser for our cause",
      icon: <DollarSign className="w-8 h-8" />,
      action: "Start Fundraising",
      path: "/fundraise"
    },
    {
      title: "Partner",
      description: "Corporate partnerships and CSR collaborations",
      icon: <Network className="w-8 h-8" />,
      action: "Partner With Us",
      path: "/partnerships"
    }
  ];

  return (
    <section id="get-involved" className="relative py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <HandHeart className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Get Involved</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            How You Can <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Make a Difference</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Every contribution, big or small, helps us create lasting change. Choose how you want to help.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {helpOptions.map((option, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -10 }}
              className="group relative p-8 rounded-2xl bg-white shadow-lg hover:shadow-xl border border-gray-100 transition-all duration-500"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-r from-emerald-100 to-amber-100 flex items-center justify-center text-emerald-600 mb-6">
                {option.icon}
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">{option.title}</h3>
              <p className="text-gray-600 mb-6">{option.description}</p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate(option.path)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 text-white font-semibold hover:from-emerald-700 hover:to-green-700 transition-all"
              >
                {option.action}
              </motion.button>
            </motion.div>
          ))}
        </div>

        {/* Live Donation Progress */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 p-8 rounded-3xl bg-gradient-to-r from-emerald-600 to-amber-500 text-white"
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-white mb-4">Live Donation Progress</h3>
              <p className="text-white/90 mb-4">Help us reach our goal for the Clean Water Initiative</p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-white/90">
                  <span>₹15,00,000 raised</span>
                  <span>₹25,00,000 goal</span>
                </div>
                <div className="h-3 bg-white/20 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-white rounded-full"
                    initial={{ width: "0%" }}
                    whileInView={{ width: "60%" }}
                    transition={{ duration: 2, delay: 0.5 }}
                  />
                </div>
                <div className="flex justify-between text-sm text-white/80">
                  <span>420 donors</span>
                  <span>60% funded</span>
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate("/donate")}
                className="px-8 py-3 rounded-xl bg-white text-emerald-700 font-semibold hover:bg-gray-100"
              >
                Donate Now
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate("/share")}
                className="px-8 py-3 rounded-xl bg-white/20 backdrop-blur-sm border border-white text-white font-semibold hover:bg-white/30"
              >
                Share Campaign
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

// --- CTA Section ---
const CTASection = () => {
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <section id="contact" className="relative py-28 bg-gradient-to-br from-emerald-600 to-amber-500 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, type: "spring" }}
          className="relative"
        >
          <div className="relative p-12 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/30 shadow-2xl overflow-hidden">
            <div className="relative z-10 text-center">
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/20 border border-white/40 mb-8"
              >
                <Sparkles className="w-5 h-5 text-white" />
                <span className="font-bold text-white">Join 10,000+ Changemakers</span>
              </motion.div>

              {/* Heading */}
              <motion.h2
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-5xl md:text-6xl font-bold mb-6 text-white"
              >
                Ready to <span className="text-white underline decoration-4 decoration-white/30">Create Change</span>?
              </motion.h2>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-xl text-white/90 mb-10 max-w-2xl mx-auto leading-relaxed"
              >
                Your journey to making a difference starts here. Join our global community and be part of something bigger than yourself.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex flex-col sm:flex-row gap-4 justify-center items-center"
              >
                <motion.button
                  whileHover={{
                    scale: 1.05,
                    boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)"
                  }}
                  whileTap={{ scale: 0.95 }}
                  onHoverStart={() => setIsHovered(true)}
                  onHoverEnd={() => setIsHovered(false)}
                  onClick={() => navigate("/signup")}
                  className="relative px-12 py-4 rounded-2xl bg-white font-bold text-emerald-700 shadow-2xl transition-all duration-300 overflow-hidden group"
                >
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-100 to-transparent -skew-x-12"
                    initial={{ x: "-100%" }}
                    animate={{ x: isHovered ? "200%" : "-100%" }}
                    transition={{ duration: 0.8 }}
                  />
                  <span className="relative flex items-center gap-3">
                    Start Your Journey
                    <motion.div
                      animate={{ x: isHovered ? 5 : 0 }}
                      transition={{ type: "spring", stiffness: 400 }}
                    >
                      <ArrowRight className="w-5 h-5" />
                    </motion.div>
                  </span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate("/login")}
                  className="px-8 py-4 rounded-2xl bg-white/20 backdrop-blur-sm border border-white font-bold text-white hover:bg-white/30 transition-all duration-300"
                >
                  Sign In
                </motion.button>
              </motion.div>

              {/* Trust Indicators */}
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                className="flex flex-wrap justify-center items-center gap-8 mt-12 pt-8 border-t border-white/30"
              >
                {[
                  { icon: <ShieldCheck className="w-5 h-5 text-white" />, text: "Certified Non-Profit" },
                  { icon: <Globe2 className="w-5 h-5 text-white" />, text: "80+ Countries" },
                  { icon: <BadgeCheck className="w-5 h-5 text-white" />, text: "Award Winning" },
                  { icon: <Network className="w-5 h-5 text-white" />, text: "10K+ Volunteers" },
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 + i * 0.1 }}
                    className="flex items-center gap-2 text-white/90 hover:text-white transition-colors"
                  >
                    {item.icon}
                    <span className="text-sm font-semibold">{item.text}</span>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

// --- Hero Section ---
const HeroSection = () => {
  const navigate = useNavigate();
  const { hero } = STATIC_DATA;

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={hero.bg}
          alt="Hero background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/90 to-emerald-800/80"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-7xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="mb-8"
        >
          <motion.div
            className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full mb-6 border border-white/20"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            <Medal className="w-4 h-4 text-amber-400" />
            <span className="text-white text-sm font-semibold">Top-Rated NGO • 4.9/5 Stars</span>
          </motion.div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white mb-6 leading-tight">
            {hero.title.split(' ').map((word, index) => (
              <motion.span
                key={index}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 + 0.2 }}
                className="inline-block mr-4 last:mr-0"
              >
                {word}
              </motion.span>
            ))}
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 1 }}
          className="text-xl md:text-2xl lg:text-3xl text-white/90 mb-12 max-w-4xl mx-auto leading-relaxed font-light"
        >
          {hero.subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="flex flex-col sm:flex-row gap-6 justify-center items-center"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(hero.ctaLink)}
            className="bg-white text-emerald-700 px-12 py-5 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-white/30 transition-all duration-300 flex items-center justify-center gap-3 group"
          >
            {hero.ctaText}
            <motion.div
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <ArrowRight className="w-5 h-5" />
            </motion.div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/login")}
            className="border-2 border-white text-white px-12 py-5 rounded-2xl font-bold text-lg hover:bg-white hover:text-emerald-700 transition-all duration-300 backdrop-blur-sm"
          >
            Sign In
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
};

// --- Success Stories Section ---
const SuccessStoriesSection = () => {
  return (
    <section id="stories" className="relative py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <Heart className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Impact Stories</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Stories of <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Hope & Transformation</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Real stories from beneficiaries, volunteers, and donors who have been part of our journey.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STATIC_DATA.successStories.map((story, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.2 }}
              whileHover={{ y: -10 }}
              className="group relative p-8 rounded-2xl bg-white shadow-lg hover:shadow-xl border border-gray-100 transition-all duration-500"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full overflow-hidden">
                  <img src={story.image} alt={story.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900">{story.name}</h4>
                  <p className="text-emerald-600 text-sm">{story.role}</p>
                </div>
              </div>
              <p className="text-gray-600 italic mb-6">"{story.quote}"</p>
              <div className="flex items-center gap-2 text-emerald-600 text-sm">
                <ExternalLink className="w-4 h-4" />
                <span>Read full story</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// --- News & Events Section ---
const NewsEventsSection = () => {
  return (
    <section id="news" className="relative py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <Newspaper className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Latest Updates</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            News & <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Events</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Stay updated with our latest campaigns, events, and success stories.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {STATIC_DATA.newsEvents.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -10 }}
              className="group relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl border border-gray-100 transition-all duration-500"
            >
              <div className="h-48 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                    {item.icon}
                  </div>
                  <div>
                    <span className="text-sm text-gray-500">{item.type}</span>
                    <p className="text-xs text-emerald-600">{item.date}</p>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">{item.title}</h3>
                <div className="flex items-center gap-2 text-emerald-600 text-sm group-hover:gap-3 transition-all">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Newsletter Signup */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="p-8 rounded-3xl bg-gradient-to-r from-emerald-600 to-amber-500 text-white"
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-white mb-2">Stay Updated</h3>
              <p className="text-white/90">Subscribe to our newsletter for monthly impact reports and updates.</p>
            </div>
            <div className="flex gap-3 w-full md:w-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white"
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-3 rounded-xl bg-white text-emerald-700 font-semibold whitespace-nowrap hover:bg-gray-100"
              >
                Subscribe
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

// --- Partners Section ---
const PartnersSection = () => {
  return (
    <section className="relative py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h3 className="text-3xl font-bold text-gray-900 mb-6">Our Trusted Partners</h3>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Collaborating with global organizations to create maximum impact
          </p>
        </motion.div>

        <div className="flex flex-wrap justify-center items-center gap-12">
          {STATIC_DATA.partners.map((partner, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ scale: 1.1 }}
              className="w-32 h-16 bg-white rounded-lg shadow-md flex items-center justify-center p-4"
            >
              <img
                src={partner.logo}
                alt={partner.name}
                className="max-w-full max-h-full object-contain"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// --- Transparency Section ---
const TransparencySection = () => {
  return (
    <section className="relative py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Transparency & Trust</span>
          </div>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Building <span className="bg-gradient-to-r from-emerald-600 to-amber-500 bg-clip-text text-transparent">Trust Through Transparency</span>
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            We believe in complete transparency about how funds are used and the impact created.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Registration Details */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="p-8 rounded-2xl bg-white shadow-lg border border-gray-100"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mb-6">
              <ShieldIcon className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Registration Details</h3>
            <ul className="space-y-3 text-gray-600">
              <li>• Registered 501(c)(3) Non-Profit</li>
              <li>• 80G & 12A Certified</li>
              <li>• FCRA Registration: 123456789</li>
              <li>• PAN: AAACH1234F</li>
              <li>• Established: 2010</li>
            </ul>
          </motion.div>

          {/* Financial Transparency */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="p-8 rounded-2xl bg-white shadow-lg border border-gray-100"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mb-6">
              <FileBarChart className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Financial Reports</h3>
            <div className="space-y-4">
              {[2023, 2022, 2021].map((year) => (
                <div key={year} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">Annual Report {year}</span>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    className="flex items-center gap-2 text-emerald-600 text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </motion.button>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Fund Utilization */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="p-8 rounded-2xl bg-white shadow-lg border border-gray-100"
          >
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center mb-6">
              <PieChart className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Fund Utilization</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Programs & Projects</span>
                  <span className="font-bold text-emerald-600">85%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-full w-[85%] bg-emerald-600 rounded-full"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Administrative Costs</span>
                  <span className="font-bold text-amber-600">10%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-full w-[10%] bg-amber-500 rounded-full"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Fundraising</span>
                  <span className="font-bold text-blue-600">5%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-full w-[5%] bg-blue-500 rounded-full"></div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

// --- Footer Component ---
const Footer = () => {
  const currentYear = new Date().getFullYear();
  const navigate = useNavigate();

  return (
    <footer className="relative bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Logo and Description */}
          <div>
            <div className="flex items-center gap-3 mb-6 cursor-pointer" onClick={() => navigate("/")}>
              <Leaf className="w-10 h-10 text-emerald-400" />
              <span className="text-2xl font-bold text-white">HopeForAll</span>
            </div>
            <p className="text-gray-400 mb-6">
              Creating sustainable change through compassion, innovation, and community partnership.
            </p>
            <div className="flex gap-4">
              {[Facebook, Twitter, Instagram, Linkedin, Youtube].map((Icon, i) => (
                <motion.a
                  key={i}
                  href="#"
                  whileHover={{ scale: 1.1 }}
                  className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 hover:bg-emerald-600 hover:text-white transition-colors"
                >
                  <Icon className="w-5 h-5" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xl font-bold text-white mb-6">Quick Links</h3>
            <ul className="space-y-3">
              {["About Us", "Our Work", "Programs", "Get Involved", "Donate", "Media", "Contact"].map((link) => (
                <li key={link}>
                  <a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-xl font-bold text-white mb-6">Contact Us</h3>
            <div className="space-y-4 text-gray-400">
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-emerald-400" />
                <span>123 Charity Street, Impact City</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-emerald-400" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center gap-3">
                <MailIcon className="w-5 h-5 text-emerald-400" />
                <span>info@hopeforall.org</span>
              </div>
            </div>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="text-xl font-bold text-white mb-6">Stay Updated</h3>
            <p className="text-gray-400 mb-4">Subscribe to our newsletter</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Your email"
                className="flex-1 px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-green-600 text-white font-semibold"
              >
                Subscribe
              </motion.button>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-gray-800 text-center text-gray-400">
          <p>© {currentYear} HopeForAll Foundation. All rights reserved.</p>
          <p className="mt-2 text-sm">Registered 501(c)(3) Non-Profit Organization</p>
        </div>
      </div>
    </footer>
  );
};

// --- WhatsApp Contact Button ---
const WhatsAppButton = () => {
  return (
    <motion.a
      href="https://wa.me/15551234567"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 2 }}
    >
      <div className="w-14 h-14 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 flex items-center justify-center shadow-xl">
        <MessageCircle className="w-7 h-7 text-white" />
      </div>
    </motion.a>
  );
};

// --- Google Map Component ---
const MapSection = () => {
  return (
    <section className="relative py-16 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 border border-emerald-200 mb-4">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">Find Us</span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-6">Global Headquarters</h3>
        </motion.div>

        <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-lg">
          <div className="h-64 bg-gradient-to-r from-emerald-600 to-amber-500 flex items-center justify-center">
            <div className="text-center text-white">
              <MapPin className="w-12 h-12 text-white mx-auto mb-4" />
              <h4 className="text-xl font-bold text-white mb-2">HopeForAll Foundation</h4>
              <p className="text-white/90">123 Charity Street, Impact City</p>
              <p className="text-white/90">Global - 100001</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// --- PieChart Component ---
const PieChart = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
  </svg>
);

// --- Final Component ---
export default function LandingPage() {
  const [activeSection, setActiveSection] = useState('home');
  const sectionRefs = {
    home: useRef(null),
    about: useRef(null),
    features: useRef(null),
    focus: useRef(null),
    projects: useRef(null),
    stats: useRef(null),
    stories: useRef(null),
    'get-involved': useRef(null),
    contact: useRef(null)
  };

  const scrollToSection = (sectionId) => {
    sectionRefs[sectionId]?.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('id');
            setActiveSection(sectionId);
          }
        });
      },
      { threshold: 0.5 }
    );

    Object.values(sectionRefs).forEach((ref) => {
      if (ref.current) {
        observer.observe(ref.current);
      }
    });

    return () => {
      Object.values(sectionRefs).forEach((ref) => {
        if (ref.current) {
          observer.unobserve(ref.current);
        }
      });
    };
  }, []);

  const [sectionVisibility, setSectionVisibility] = useState(null);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/landing-page/content`);
        const json = await res.json();
        if (json?.success && json?.data) {
          const c = json.data;
          // Transform backend content to this page's data shape
          const transformed = {
            hero: {
              title: c.hero?.title || STATIC_DATA.hero.title,
              subtitle: c.hero?.subtitle || STATIC_DATA.hero.subtitle,
              ctaText: c.hero?.ctaText || STATIC_DATA.hero.ctaText,
              ctaLink: c.hero?.ctaLink || STATIC_DATA.hero.ctaLink,
              bg: c.hero?.backgroundImage || STATIC_DATA.hero.bg
            },
            about: {
              title: c.about?.title || "About Our Mission",
              description: c.about?.description || "We are committed to driving sustainable change across communities by mobilizing donors, volunteers, and partners.",
              image: c.about?.image || null,
              imageAlt: c.about?.imageAlt || null,
              isActive: c.about?.isActive ?? true
            },
            features: (c.features || []).map(f => ({
              icon: mapFeatureIcon(f.icon),
              title: f.title,
              description: f.description,
              color: f.color || "from-emerald-400 to-green-500",
              image: f.image || STATIC_DATA.features[0].image,
              imageAlt: f.imageAlt || f.title
            })),
            stats: (c.stats || []).map(s => ({
              label: s.label,
              value: s.value,
              icon: mapStatIcon(s.icon),
              trend: s.trend || "",
              description: s.description || ""
            })),
            projects: (c.projects || []).map(p => ({
              title: p.title,
              icon: <Target className="w-8 h-8" />, // basic icon
              progress: p.progress || 0,
              donors: p.donors || 0,
              color: (p.color?.startsWith('bg-') ? p.color : 'bg-emerald-500'),
              location: p.location || '',
              status: p.status || 'Ongoing',
              image: p.image || STATIC_DATA.projects[0].image
            })),
            focusAreas: (c.focusAreas || []).map(a => ({
              title: a.title,
              icon: <TargetIcon className="w-10 h-10" />,
              description: a.description,
              color: a.color || "from-emerald-400 to-green-500"
            })),
            // Map backend testimonials to success stories for display
            successStories: (c.testimonials && c.testimonials.length > 0)
              ? (c.testimonials || [])
                .filter(t => t.isActive !== false)
                .map(t => ({
                  name: t.name,
                  role: t.role,
                  quote: t.content,
                  image: t.image || "https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&w=400"
                }))
              : STATIC_DATA.successStories,
            newsEvents: (c.newsEvents && c.newsEvents.length > 0)
              ? (c.newsEvents || []).filter(n => n.isActive !== false).map(n => ({
                title: n.title,
                date: n.date,
                type: n.type,
                icon: (n.type === 'Event') ? <CalendarDays className="w-5 h-5" />
                  : (n.type === 'Campaign') ? <TreePine className="w-5 h-5" />
                    : <FileBarChart className="w-5 h-5" />,
                image: n.image || STATIC_DATA.newsEvents?.[0]?.image
              }))
              : STATIC_DATA.newsEvents,
            partners: (c.partners || STATIC_DATA.partners)
          };
          STATIC_DATA = transformed;
          setSectionVisibility(c.sectionVisibility || null);
          setDataVersion(v => v + 1);
        }
      } catch (e) {
        // keep static if fetch fails
      }
    };
    loadContent();
  }, []);

  return (
    <div className="bg-white">
      <div ref={sectionRefs.home} id="home">
        <HeroSection />
      </div>

      <div ref={sectionRefs.about} id="about">
        <AboutSection />
      </div>

      {(sectionVisibility?.features ?? true) && (
        <div ref={sectionRefs.features} id="features">
          <FeaturesSection />
        </div>
      )}

      <div ref={sectionRefs.focus} id="focus">
        <FocusAreasSection />
      </div>

      {(sectionVisibility?.projects ?? true) && (
        <div ref={sectionRefs.projects} id="projects">
          <ProjectsSection />
        </div>
      )}

      {(sectionVisibility?.stats ?? true) && (
        <div ref={sectionRefs.stats} id="stats">
          <StatsSection />
        </div>
      )}

      <div ref={sectionRefs.stories} id="stories">
        <SuccessStoriesSection />
      </div>

      <div ref={sectionRefs['get-involved']} id="get-involved">
        <HelpSection />
      </div>

      <TransparencySection />

      {(sectionVisibility?.newsEvents ?? true) && (
        <div ref={sectionRefs.contact} id="contact">
          <NewsEventsSection />
        </div>
      )}

      {(sectionVisibility?.partners ?? true) && (
        <PartnersSection />
      )}
      <MapSection />
      <CTASection />
      <Footer />
      <WhatsAppButton />
    </div>
  );
}