#ifndef GYX_BINARY_TREE_HPP
#define GYX_BINARY_TREE_HPP
#include "utility.hpp"
#include "vector.hpp"
#include "tree_traverse.hpp"
#include <cstddef>
#include <type_traits>
#include <iostream>

namespace gyx
{
    template <typename T>
    class binary_tree
    {
    public:
        class binary_tree_node
        {
            friend class binary_tree;

        private:
            T val_;
            binary_tree_node *left_;
            binary_tree_node *right_;

        public:
            explicit binary_tree_node(const T &v, binary_tree_node *l = nullptr, binary_tree_node *r = nullptr) : val_(v), left_(l), right_(r) {}
            explicit binary_tree_node(T &&v, binary_tree_node *l = nullptr, binary_tree_node *r = nullptr) : val_(move(v)), left_(l), right_(r) {}
            ~binary_tree_node() {}

            binary_tree_node(const binary_tree_node &other) = default;
            binary_tree_node(binary_tree_node &&other) noexcept : val_(move(other.val_)), left_(other.left_), right_(other.right_)
            {
                other.left_ = nullptr;
                other.right_ = nullptr;
            }

            binary_tree_node &operator=(const binary_tree_node &other) = default;
            binary_tree_node &operator=(binary_tree_node &&other) noexcept
            {
                if (this != &other)
                {
                    val_ = move(other.val_);
                    left_ = other.left_;
                    right_ = other.right_;
                    other.left_ = nullptr;
                    other.right_ = nullptr;
                }
                return *this;
            }

            T &value() { return val_; }
            const T &value() const { return val_; }
            binary_tree_node *left() { return left_; }
            binary_tree_node *right() { return right_; }
            const binary_tree_node *left() const { return left_; }
            const binary_tree_node *right() const { return right_; }
        };

    private:
        binary_tree_node *root_;

        void destroy() // 后序，迭代地析构所有节点
        {
            post_order([](binary_tree_node *n) -> void
                       { delete n; });
        }

        size_t get_height(const binary_tree_node *rt) const
        {
            if (!rt)
            {
                return 0;
            }
            return 1 + max(get_height(rt->left_), get_height(rt->right_));
        }

        binary_tree_node *build_tree(const vector<T> &preorder, const vector<T> &inorder, int pre_begin, int in_begin, int length)
        {
            if (length == 0)
            {
                return nullptr;
            }
            binary_tree_node *rt = new binary_tree_node(preorder[pre_begin]);
            int rt_idx = in_begin;
            while (inorder[rt_idx] != rt->val_)
            {
                rt_idx++;
            }

            rt->left_ = build_tree(preorder, inorder, pre_begin + 1, in_begin, rt_idx - in_begin);
            rt->right_ = build_tree(preorder, inorder, pre_begin + 1 + rt_idx - in_begin, 1 + rt_idx, length - 1 - rt_idx + in_begin);

            return rt;
        }

    public:
        struct construct_from_input_t // int版本特殊构造，用于实验8要求
        {
        };

        binary_tree() : root_(nullptr) {} // 空树
        binary_tree(const binary_tree &other) = delete;
        binary_tree &operator=(const binary_tree &other) = delete;

        binary_tree(binary_tree &&other) noexcept : root_(other.root_) { other.root_ = nullptr; }
        binary_tree &operator=(binary_tree &&other) noexcept
        {
            if (this != &other)
            {
                swap(root_, other.root_);
                // 如果单纯拷贝/移动指针，this原有的树会泄露。因此通过swap转移到other，跟随other正常销毁
            }
            return *this;
        }

        binary_tree(const T &val, binary_tree &&l, binary_tree &&r) // 左右子树构造，只接受右值
        {
            root_ = new binary_tree_node(val, l.root_, r.root_);
            l.root_ = nullptr;
            r.root_ = nullptr;
        }
        binary_tree(T &&val, binary_tree &&l, binary_tree &&r) // 左右子树构造
        {
            root_ = new binary_tree_node(move(val), l.root_, r.root_);
            l.root_ = nullptr;
            r.root_ = nullptr;
        }

        explicit binary_tree(const T &val) : root_(new binary_tree_node(val)) {}  // 单根构造
        explicit binary_tree(T &&val) : root_(new binary_tree_node(move(val))) {} // 单根构造

        binary_tree(const vector<T> &preorder, const vector<T> &inorder) // 前序+中序构造，需要调用者保证合法
        {
            root_ = build_tree(preorder, inorder, 0, 0, preorder.size());
        }

        template <typename U = T, typename std::enable_if<std::is_same<U, int>::value, int>::type = 0>
        binary_tree(int n, construct_from_input_t) // 对于值类型为int的树特化一个构造(用于作业要求)
        {
            auto v = vector<binary_tree_node *>(n + 1, nullptr);
            for (int i = 1; i <= n; i++)
            {
                v[i] = new binary_tree_node(i);
            }
            for (int i = 1; i <= n; i++)
            {
                int l, r;
                std::cin >> l >> r;
                if (l != -1)
                {
                    v[i]->left_ = v[l];
                }
                if (r != -1)
                {
                    v[i]->right_ = v[r];
                }
            }
            root_ = v[1];
        }
        ~binary_tree() // 后序遍历，逐个析构
        {
            destroy();
        }

#pragma region 非const遍历接口
        template <typename Operation_type>
        void pre_order(Operation_type &&op, recursive_t) { pre_order_impl_recursion(root_, op); } // 递归先序,操作类必须能接受binary_tree_node*
        template <typename Operation_type>
        void pre_order(Operation_type &&op, iterative_t) { pre_order_impl_iter(root_, op); } // 迭代先序,操作类必须能接受binary_tree_node*
        template <typename Operation_type>
        void pre_order(Operation_type &&op) { pre_order_impl_iter(root_, op); } // 默认迭代先序,操作类必须能接受binary_tree_node*

        template <typename Operation_type>
        void in_order(Operation_type &&op, recursive_t) { in_order_impl_recursion(root_, op); } // 递归中序,操作类必须能接受binary_tree_node*
        template <typename Operation_type>
        void in_order(Operation_type &&op, iterative_t) { in_order_impl_iter(root_, op); } // 迭代中序,操作类必须能接受binary_tree_node*
        template <typename Operation_type>
        void in_order(Operation_type &&op) { in_order_impl_iter(root_, op); } // 默认迭代中序,操作类必须能接受binary_tree_node*

        template <typename Operation_type>
        void post_order(Operation_type &&op, recursive_t) { post_order_impl_recursion(root_, op); } // 递归后序,操作类必须能接受binary_tree_node*
        template <typename Operation_type>
        void post_order(Operation_type &&op, iterative_t) { post_order_impl_iter(root_, op); } // 迭代后序,操作类必须能接受binary_tree_node*
        template <typename Operation_type>
        void post_order(Operation_type &&op) { post_order_impl_iter(root_, op); } // 默认迭代后序,操作类必须能接受binary_tree_node*

        template <typename Operation_type>
        void level_order(Operation_type &&op) { level_order_impl(root_, op); } // 层序,操作类必须能接受binary_tree_node*
#pragma endregion

#pragma region const遍历接口
        template <typename Operation_type>
        void pre_order(Operation_type &&op, recursive_t) const { pre_order_impl_recursion(root_, op); } // 递归先序,操作类必须能接受const binary_tree_node*
        template <typename Operation_type>
        void pre_order(Operation_type &&op, iterative_t) const { pre_order_impl_iter(root_, op); } // 迭代先序,操作类必须能接受const binary_tree_node*
        template <typename Operation_type>
        void pre_order(Operation_type &&op) const { pre_order_impl_iter(root_, op); } // 默认迭代先序,操作类必须能接受const binary_tree_node*

        template <typename Operation_type>
        void in_order(Operation_type &&op, recursive_t) const { in_order_impl_recursion(root_, op); } // 递归中序,操作类必须能接受const binary_tree_node*
        template <typename Operation_type>
        void in_order(Operation_type &&op, iterative_t) const { in_order_impl_iter(root_, op); } // 迭代中序,操作类必须能接受const binary_tree_node*
        template <typename Operation_type>
        void in_order(Operation_type &&op) const { in_order_impl_iter(root_, op); } // 默认迭代中序,操作类必须能接受const binary_tree_node*

        template <typename Operation_type>
        void post_order(Operation_type &&op, recursive_t) const { post_order_impl_recursion(root_, op); } // 递归后序,操作类必须能接受const binary_tree_node*
        template <typename Operation_type>
        void post_order(Operation_type &&op, iterative_t) const { post_order_impl_iter(root_, op); } // 迭代后序,操作类必须能接受const binary_tree_node*
        template <typename Operation_type>
        void post_order(Operation_type &&op) const { post_order_impl_iter(root_, op); } // 默认迭代后序,操作类必须能接受const binary_tree_node*

        template <typename Operation_type>
        void level_order(Operation_type &&op) const { level_order_impl(root_, op); } // 层序,操作类必须能接受const binary_tree_node*
#pragma endregion

        size_t size() const
        {
            size_t sz = 0;
            pre_order([&sz](const binary_tree_node *) -> void
                      { sz++; });
            return sz;
        }

        size_t height() const
        {
            return get_height(root_);
        }

        binary_tree_node *root() { return root_; }
        const binary_tree_node *root() const { return root_; }
    };

} // namespace gyx

#endif
