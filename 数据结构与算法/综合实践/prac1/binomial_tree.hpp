#ifndef GYX_BINOMIAL_TREE_HPP
#define GYX_BINOMIAL_TREE_HPP

#include "D:\my_projects\cpp_program\数据结构与算法\tests\my_stl\list.hpp"
#include "D:\my_projects\cpp_program\数据结构与算法\tests\my_stl\utility.hpp"

namespace gyx
{

    template <typename T, typename Cmp = less<>>
    struct tree_node
    {
    public:
        T val;
        bool is_infinitesimal;  // 是否是无穷小
        list<tree_node *> sons; // 孩子们
        size_t level;           // 以此节点为根的树的层级
        tree_node *father;      // 父节点
        tree_node(const T &v) : val(v), is_infinitesimal(false), sons(), level(0), father(nullptr) {}

        bool operator<(const tree_node &other) const noexcept
        {
            if (is_infinitesimal)
                return true;
            else if (other.is_infinitesimal)
                return false;
            else
                return val < other.val;
        }
    };

    template <typename T, typename Cmp = less<>>
    inline void del_tree(tree_node<T, Cmp> *rt) // 析构一个rt为根的树
    {
        if (!rt)
        {
            return;
        }
        for (auto nd : rt->sons)
        {
            del_tree(nd);
        }
        delete rt;
    }

    template <typename T, typename Cmp = less<>>
    inline tree_node<T, Cmp> *link_trees(tree_node<T, Cmp> *pt1, tree_node<T, Cmp> *pt2) // 两个树合并，要求必须level相同，合成level+1的树，返回胜出者指针
    {
        Cmp cmp{};
        if (cmp(*pt1, *pt2))
        { // 1为根，2为子树
            pt1->sons.push_back(pt2);
            pt1->level++;
            pt2->father = pt1;
            return pt1;
        }
        else
        { // 2为根，1为子树
            pt2->sons.push_back(pt1);
            pt2->level++;
            pt1->father = pt2;
            return pt2;
        }
    }

} // namespace gyx

#endif
