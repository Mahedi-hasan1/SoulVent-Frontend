"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { Home, Search, MessageCircle, Users, UserPlus, User, LogOut, PlusSquare } from "lucide-react";
import AddPostModal from "./AddPostModal";


const navItems = [
	{ label: "Main", icon: Home },
	{ label: "Search", icon: Search },
	{ label: "Add Post", icon: PlusSquare },
	{ label: "Messages", icon: MessageCircle },
	{ label: "Followers", icon: Users },
	{ label: "Following", icon: UserPlus },
	{ label: "Profile", icon: User },
	{ label: "Logout", icon: LogOut },
];

export default function Navigation() {
	const router = useRouter();
	const [showAddPost, setShowAddPost] = React.useState(false);
	const handleNavClick = (label: string) => {
		console.debug('[Navigation] clicked:', label);
		switch (label) {
			case 'Logout':
				localStorage.removeItem('token');
				localStorage.removeItem('user');
				router.replace('/auth');
				break;
			case 'Add Post':
				setShowAddPost(true);
				break;
			case 'Main':
				try { router.push('/'); } catch (e) { console.error(e); }
				break;
			case 'Profile': {
				const uStr = localStorage.getItem('user');
				if (uStr) {
					try {
						const u = JSON.parse(uStr);
						if (u?.username) router.push(`/${u.username}`);
					} catch (e) { console.error('Profile nav parse error', e); }
				}
				break;
			}
			case 'Search':
				try { router.push('/search'); console.debug('[Navigation] navigating to /search'); } catch (e) { console.error(e); }
				break;
			default:
				console.debug('[Navigation] no handler for', label);
		}
	};
	return (
		<>
			<nav className="flex flex-col gap-4 w-full">
				{navItems.map(({ label, icon: Icon }) => (
					<button
						type="button"
						key={label}
						className="flex items-center gap-3 px-4 py-2 rounded-lg transition-all backdrop-blur-md bg-card/60 hover:bg-card/80 hover:shadow-lg hover:ring-2 hover:ring-primary/30 font-semibold"
						onClick={() => handleNavClick(label)}
					>
						<Icon className="w-5 h-5" />
						<span>{label}</span>
					</button>
				))}
			</nav>
			<AddPostModal open={showAddPost} onClose={() => setShowAddPost(false)} />
		</>
	);
}
